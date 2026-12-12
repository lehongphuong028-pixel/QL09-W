import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from './index.js';
import vercelHandler from '../api/index.js';
import { localApi } from '../src/localEngine.js';
import { offsetDateISO } from './data/seed.js';

async function startTestServer() {
  const { app } = createApp({ persist: false });
  return new Promise((resolve) => {
    const server = app.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${port}` });
    });
  });
}

test('Full restaurant reservation lifecycle, anti double-booking, pre-order, deposit, events, reviews, reports & AI tool calling', async (t) => {
  const { server, baseUrl } = await startTestServer();
  t.after(() => server.close());

  const today = offsetDateISO(0);

  // 1. Bootstrap
  const bootRes = await fetch(`${baseUrl}/api/bootstrap`);
  assert.equal(bootRes.status, 200);
  const boot = await bootRes.json();
  assert.equal(boot.tables.length, 14);
  assert.ok(boot.menuItems.length >= 30);
  assert.equal(boot.eventPackages.length, 3);

  // 2. Availability check
  const availRes = await fetch(`${baseUrl}/api/tables/availability?date=${today}&timeSlot=19:30&guests=4`);
  const avail = await availRes.json();
  assert.equal(avail.totalTables, 14);
  const b04 = avail.tables.find((x) => x.code === 'B04');
  assert.equal(b04.status, 'available');
  const b05 = avail.tables.find((x) => x.code === 'B05');
  assert.equal(b05.status, 'booked'); // Seed MN-2841 booked B05

  // 3. Create reservation with pre-order & deposit calculation
  const createRes = await fetch(`${baseUrl}/api/reservations`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      customerName: 'Nguyễn Văn Test',
      phone: '0909555666',
      date: today,
      timeSlot: '19:30',
      guests: 4,
      tableId: 'B04',
      preOrderItems: [{ menuId: 'm-01', quantity: 2 }], // 2 * 340,000 = 680,000
      paymentMethod: 'VietQR',
    }),
  });
  assert.equal(createRes.status, 201);
  const created = await createRes.json();
  assert.match(created.code, /^MN-\d{4}$/);
  assert.equal(created.preOrderTotal, 680000);
  assert.equal(created.depositAmount, 200000 + Math.round(680000 * 0.3));
  assert.equal(created.status, 'pending_deposit');

  // 4. Anti double-booking check (must return 409)
  const dupRes = await fetch(`${baseUrl}/api/reservations`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      customerName: 'Khách Trùng Bàn',
      phone: '0909777888',
      date: today,
      timeSlot: '19:30',
      guests: 4,
      tableId: 'B04',
    }),
  });
  assert.equal(dupRes.status, 409);
  const dupBody = await dupRes.json();
  assert.equal(dupBody.code, 'TABLE_CONFLICT');

  // 5. Confirm deposit payment
  const payRes = await fetch(`${baseUrl}/api/reservations/${created.id}/pay-deposit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ paymentMethod: 'VNPay' }),
  });
  assert.equal(payRes.status, 200);
  const paid = await payRes.json();
  assert.equal(paid.depositPaid, true);
  assert.equal(paid.status, 'confirmed');

  // 6. Lookup reservation
  const lookupRes = await fetch(`${baseUrl}/api/reservations/lookup?code=${created.code}&phone=0909555666`);
  assert.equal(lookupRes.status, 200);
  const looked = await lookupRes.json();
  assert.equal(looked.tableCode, 'B04');

  // 7. Kitchen Prep Board
  const kitRes = await fetch(`${baseUrl}/api/kitchen/prep?date=${today}`);
  assert.equal(kitRes.status, 200);
  const kitchen = await kitRes.json();
  assert.ok(kitchen.slots.some((s) => s.timeSlot === '19:30'));

  // 8. Banquet/Event booking
  const evtRes = await fetch(`${baseUrl}/api/events`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      customerName: 'Công ty Test',
      phone: '0901999888',
      packageId: 'pkg-corporate',
      date: offsetDateISO(7),
      guests: 20,
    }),
  });
  assert.equal(evtRes.status, 201);
  const evt = await evtRes.json();
  assert.match(evt.code, /^EV-\d{4}$/);

  // 9. Verified review with reservation code
  const revRes = await fetch(`${baseUrl}/api/reviews`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      customerName: 'Nguyễn Văn Test',
      reservationCode: created.code,
      rating: 5,
      comment: 'Trải nghiệm tuyệt vời!',
    }),
  });
  assert.equal(revRes.status, 201);
  const rev = await revRes.json();
  assert.equal(rev.verified, true);

  // 10. Reports
  const repRes = await fetch(`${baseUrl}/api/reports`);
  assert.equal(repRes.status, 200);
  const reports = await repRes.json();
  assert.ok(reports.kpis.totalDepositCollected > 0);
  assert.ok(reports.kpis.showUpRate > 0);

  // 11. Chatbot AI Tool Calling: check availability
  const chatAvailRes = await fetch(`${baseUrl}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message: 'Tối nay 19:30 cho 4 người còn bàn nào?' }),
  });
  assert.equal(chatAvailRes.status, 200);
  const chatAvail = await chatAvailRes.json();
  assert.equal(chatAvail.toolCalls[0].name, 'check_table_availability');

  // 12. Chatbot AI Tool Calling: create reservation via chat
  const chatBookRes = await fetch(`${baseUrl}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      message: 'Đặt bàn B06 lúc 19:30 hôm nay cho 4 người, tên Trần Bình, SĐT 0911223344',
    }),
  });
  assert.equal(chatBookRes.status, 200);
  const chatBook = await chatBookRes.json();
  assert.equal(chatBook.toolCalls[0].name, 'create_reservation');
  assert.equal(chatBook.action.type, 'reservation_created');
  assert.equal(chatBook.action.reservation.tableCode, 'B06');

  // 13. Realtime SSE /api/stream endpoint returns text/event-stream
  const sseController = new AbortController();
  const sseRes = await fetch(`${baseUrl}/api/stream`, { signal: sseController.signal });
  assert.equal(sseRes.status, 200);
  assert.match(sseRes.headers.get('content-type') || '', /text\/event-stream/);
  sseController.abort();
});

test('Vercel serverless deployment configuration is complete and valid', () => {
  assert.equal(typeof vercelHandler, 'function');
  const vercelJson = JSON.parse(fs.readFileSync(path.resolve('vercel.json'), 'utf8'));
  assert.equal(vercelJson.outputDirectory, 'dist');
  assert.ok(vercelJson.rewrites.some((r) => r.destination === '/api/index.js'));
  assert.ok(
    fs.existsSync(path.resolve('.github/workflows/deploy-vercel.yml')) ||
      fs.existsSync(path.resolve('../.github/workflows/deploy-vercel.yml'))
  );
});

test('Standalone mode (no server) executes full reservation, anti double-booking & AI tool calling', async () => {
  localApi.resetLocalData();
  const today = offsetDateISO(0);

  const boot = await localApi.bootstrap();
  assert.equal(boot.tables.length, 14);

  const created = await localApi.createReservation({
    customerName: 'Khách Chế Độ Độc Lập',
    phone: '0908111222',
    date: today,
    timeSlot: '19:30',
    guests: 4,
    tableId: 'B04',
    preOrderItems: [{ menuId: 'm-01', quantity: 1 }],
  });
  assert.match(created.code, /^MN-\d{4}$/);

  await assert.rejects(
    () =>
      localApi.createReservation({
        customerName: 'Khách Trùng Bàn Offline',
        phone: '0908333444',
        date: today,
        timeSlot: '19:30',
        guests: 4,
        tableId: 'B04',
      }),
    (err) => err.code === 'TABLE_CONFLICT'
  );

  const paid = await localApi.payDeposit(created.id, 'VietQR');
  assert.equal(paid.depositPaid, true);
  assert.equal(paid.status, 'confirmed');

  const chatRes = await localApi.sendChat({ message: 'Tối nay 19:30 cho 4 người còn bàn nào?' });
  assert.equal(chatRes.toolCalls[0].name, 'check_table_availability');
});
