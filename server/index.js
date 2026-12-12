import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import { createStore } from './store.js';
import { RESTAURANT_INFO, TIME_SLOTS, formatDateISO } from './data/seed.js';
import { CHATBOT_TOOL_DECLARATIONS, handleChatMessage } from './chatbot.js';

import {
  insertReservationToSql,
  updateReservationInSql,
  insertEventToSql,
  insertReviewToSql,
  updateMenuAvailabilityInSql,
  getSqlDatabaseSummary,
} from './sqlRepository.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function createApp({ persist = true, dbPath } = {}) {
  const app = express();
  const store = createStore({ persist, dbPath });
  const liveClients = new Set();

  function broadcastLive(reason = 'update') {
    const payload = `data: ${JSON.stringify({ type: reason, ts: Date.now() })}\n\n`;
    for (const client of liveClients) {
      try {
        client.write(payload);
      } catch {
        liveClients.delete(client);
      }
    }
  }

  app.use(cors());
  app.use(express.json());

  // Realtime SSE stream (placed BEFORE static/catch-all so it never 404s)
  app.get('/api/stream', (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();
    res.write(`data: ${JSON.stringify({ type: 'connected', ts: Date.now() })}\n\n`);
    liveClients.add(res);
    req.on('close', () => liveClients.delete(res));
  });

  // Health & Bootstrap
  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      service: 'moc-nhien-dining-api',
      today: formatDateISO(new Date()),
      chatbotMode: process.env.GEMINI_API_KEY ? 'gemini_tool_calling' : 'builtin_tool_calling',
    });
  });

  app.get('/api/bootstrap', (_req, res) => {
    const state = store.getState();
    res.json({
      restaurant: RESTAURANT_INFO,
      timeSlots: TIME_SLOTS,
      tables: state.tables,
      menuCategories: state.menuCategories,
      menuItems: state.menuItems,
      eventPackages: state.eventPackages,
      today: formatDateISO(new Date()),
      chatbotTools: CHATBOT_TOOL_DECLARATIONS.map((t) => ({ name: t.name, description: t.description })),
    });
  });

  // Sơ đồ bàn & Kiểm tra bàn trống theo khung giờ + số khách
  app.get('/api/tables/availability', (req, res) => {
    const date = req.query.date || formatDateISO(new Date());
    const timeSlot = req.query.timeSlot || '19:30';
    const guests = Number(req.query.guests) || 2;
    const zone = req.query.zone || 'all';

    const tables = store.getTableAvailability({ date, timeSlot, guests, zone });
    const availableCount = tables.filter((t) => t.status === 'available').length;
    const bookedCount = tables.filter((t) => t.status === 'booked').length;

    res.json({
      date,
      timeSlot,
      guests,
      zone,
      totalTables: tables.length,
      availableCount,
      bookedCount,
      tables,
    });
  });

  // Thực đơn
  app.get('/api/menu', (req, res) => {
    const state = store.getState();
    const { category, search, signature } = req.query;
    let items = state.menuItems;

    if (category && category !== 'all') {
      items = items.filter((m) => m.category === category);
    }
    if (signature === 'true') {
      items = items.filter((m) => m.signature);
    }
    if (search) {
      const q = String(search).toLowerCase();
      items = items.filter(
        (m) =>
          m.name.toLowerCase().includes(q) ||
          m.description.toLowerCase().includes(q) ||
          (m.tags || []).some((t) => t.toLowerCase().includes(q))
      );
    }

    res.json({
      categories: state.menuCategories,
      items,
    });
  });

  app.patch('/api/menu/:id', (req, res) => {
    try {
      const updated = store.toggleMenuAvailability(req.params.id, req.body.available);
      broadcastLive('menu_updated');
      res.json(updated);
    } catch (err) {
      res.status(err.status || 400).json({ error: err.message });
    }
  });

  // Tính thử tiền cọc
  app.post('/api/reservations/quote', (req, res) => {
    const { tableId, preOrderItems = [] } = req.body || {};
    const table = store.getTableById(tableId);
    const quote = store.calculateDeposit({ table, preOrderItems });
    res.json(quote);
  });

  // Đặt bàn + Đặt món trước + Chống trùng bàn
  app.post('/api/reservations', (req, res) => {
    try {
      const reservation = store.createReservation(req.body || {});
      broadcastLive('reservation_created');
      res.status(201).json(reservation);
    } catch (err) {
      res.status(err.status || 400).json({ error: err.message, code: err.code || 'BAD_REQUEST' });
    }
  });

  // Tra cứu đặt chỗ (khách hàng)
  app.get('/api/reservations/lookup', (req, res) => {
    const { code, phone } = req.query;
    if (!code) {
      return res.status(400).json({ error: 'Vui lòng nhập mã đặt chỗ.' });
    }
    const found = store.lookupReservation({ code, phone });
    if (!found) {
      return res.status(404).json({
        error: 'Không tìm thấy thông tin đặt chỗ khớp với mã và số điện thoại đã nhập.',
      });
    }
    return res.json(found);
  });

  // Danh sách đặt chỗ (Admin)
  app.get('/api/reservations', (req, res) => {
    const { date, status, search } = req.query;
    let list = store.getState().reservations;

    if (date && date !== 'all') {
      list = list.filter((r) => r.date === date);
    }
    if (status && status !== 'all') {
      list = list.filter((r) => r.status === status);
    }
    if (search) {
      const q = String(search).toLowerCase();
      list = list.filter(
        (r) =>
          r.code.toLowerCase().includes(q) ||
          r.customerName.toLowerCase().includes(q) ||
          r.phone.includes(q) ||
          r.tableCode.toLowerCase().includes(q)
      );
    }
    res.json({ reservations: list });
  });

  // Cập nhật đặt chỗ (đổi giờ, đổi bàn chống trùng bàn, check-in, no-show, hủy)
  app.patch('/api/reservations/:id', (req, res) => {
    try {
      const updated = store.updateReservation(req.params.id, req.body || {});
      broadcastLive('reservation_updated');
      res.json(updated);
    } catch (err) {
      res.status(err.status || 400).json({ error: err.message, code: err.code || 'UPDATE_FAILED' });
    }
  });

  // Xác nhận thanh toán đặt cọc
  app.post('/api/reservations/:id/pay-deposit', (req, res) => {
    try {
      const updated = store.confirmDeposit(req.params.id, req.body?.paymentMethod);
      broadcastLive('deposit_paid');
      res.json(updated);
    } catch (err) {
      res.status(err.status || 400).json({ error: err.message });
    }
  });

  // Bảng chuẩn bị bếp theo khung giờ
  app.get('/api/kitchen/prep', (req, res) => {
    const date = req.query.date || formatDateISO(new Date());
    res.json(store.getKitchenPrep(date === 'all' ? null : date));
  });

  // Đặt tiệc / Sự kiện (Mức Tốt)
  app.get('/api/events', (_req, res) => {
    const state = store.getState();
    res.json({ packages: state.eventPackages, events: state.events });
  });

  app.post('/api/events', (req, res) => {
    try {
      const created = store.createEvent(req.body || {});
      res.status(201).json(created);
    } catch (err) {
      res.status(err.status || 400).json({ error: err.message });
    }
  });

  app.patch('/api/events/:id', (req, res) => {
    try {
      const updated = store.updateEventStatus(req.params.id, req.body?.status);
      res.json(updated);
    } catch (err) {
      res.status(err.status || 400).json({ error: err.message });
    }
  });

  // Đánh giá nhà hàng (Mức Tốt)
  app.get('/api/reviews', (_req, res) => {
    const reviews = store.getState().reviews;
    const count = reviews.length;
    const avg = count ? Number((reviews.reduce((s, r) => s + r.rating, 0) / count).toFixed(1)) : 5.0;
    const avgFood = count ? Number((reviews.reduce((s, r) => s + (r.foodRating || r.rating), 0) / count).toFixed(1)) : 5.0;
    const avgSpace = count ? Number((reviews.reduce((s, r) => s + (r.spaceRating || r.rating), 0) / count).toFixed(1)) : 5.0;
    const avgService = count ? Number((reviews.reduce((s, r) => s + (r.serviceRating || r.rating), 0) / count).toFixed(1)) : 5.0;
    const distribution = [5, 4, 3, 2, 1].map((star) => ({
      star,
      count: reviews.filter((r) => r.rating === star).length,
    }));

    res.json({
      summary: { count, avg, avgFood, avgSpace, avgService, distribution },
      reviews,
    });
  });

  app.post('/api/reviews', (req, res) => {
    try {
      const created = store.createReview(req.body || {});
      res.status(201).json(created);
    } catch (err) {
      res.status(err.status || 400).json({ error: err.message });
    }
  });

  // Báo cáo & Thống kê (MVP)
  app.get('/api/reports', (_req, res) => {
    res.json(store.getReports());
  });

  // Chatbot AI Tool Calling (Mức Tốt)
  app.post('/api/chat', async (req, res) => {
    try {
      const { message, history = [], context = {} } = req.body || {};
      if (!message?.trim()) {
        return res.status(400).json({ error: 'Vui lòng nhập nội dung tin nhắn.' });
      }
      const response = await handleChatMessage({ store, message, history, context });
      if (['reservation_created', 'reservation_cancelled'].includes(response.action?.type)) {
        broadcastLive(response.action.type);
      }
      return res.json(response);
    } catch (err) {
      return res.status(500).json({ error: err.message || 'Lỗi xử lý trợ lý AI.' });
    }
  });

  // Serve Vite production build when dist/ exists (local / Node server)
  const distDir = path.resolve(__dirname, '..', 'dist');
  if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get(/^(?!\/api).*/, (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  // Fallback 404 JSON for unknown /api routes
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found' });
  });

  return { app, store };
}

const defaultInstance = createApp();
export default defaultInstance.app;

const isMain = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isMain && !process.env.VERCEL) {
  const port = Number(process.env.PORT) || 3001;
  defaultInstance.app.listen(port, '0.0.0.0', () => {
    console.log(`Mộc Nhiên Dining Web & API: http://localhost:${port}`);
    for (const addresses of Object.values(os.networkInterfaces())) {
      for (const address of addresses || []) {
        if (address.family === 'IPv4' && !address.internal) {
          console.log(`LAN: http://${address.address}:${port}`);
        }
      }
    }
  });
}
