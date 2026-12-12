import {
  RESTAURANT_INFO,
  TIME_SLOTS,
  createInitialData,
  formatDateISO,
} from '../server/data/seed.js';
import { CHATBOT_TOOL_DECLARATIONS, handleChatMessage } from '../server/chatbot.js';

const STORAGE_KEY = 'moc_nhien_dining_standalone_v4';
const ACTIVE_BOOKING_STATUSES = new Set(['pending_deposit', 'confirmed', 'checked_in']);

function createBrowserStore() {
  let state;

  function load() {
    try {
      const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(STORAGE_KEY) : null;
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.tables?.length && parsed?.menuItems?.length) {
          return parsed;
        }
      }
    } catch {
      // ignore storage errors
    }
    return createInitialData();
  }

  state = load();

  function save() {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      }
    } catch {
      // ignore quota/private-mode errors
    }
  }

  function reset() {
    state = createInitialData();
    save();
    return state;
  }

  function generateCode(prefix) {
    let code;
    const existing = new Set([
      ...state.reservations.map((r) => r.code),
      ...state.events.map((e) => e.code),
    ]);
    do {
      const num = Math.floor(1000 + Math.random() * 8999);
      code = `${prefix}-${num}`;
    } while (existing.has(code));
    return code;
  }

  function getTableById(tableId) {
    return state.tables.find(
      (t) =>
        t.id.toLowerCase() === String(tableId || '').trim().toLowerCase() ||
        t.code.toLowerCase() === String(tableId || '').trim().toLowerCase()
    );
  }

  function findTableConflict({ tableId, date, timeSlot, excludeReservationId = null }) {
    return state.reservations.find(
      (r) =>
        r.id !== excludeReservationId &&
        r.tableId === tableId &&
        r.date === date &&
        r.timeSlot === timeSlot &&
        ACTIVE_BOOKING_STATUSES.has(r.status)
    );
  }

  function getTableAvailability({ date, timeSlot, guests = 2, zone = 'all' }) {
    const guestCount = Math.max(1, Number(guests) || 2);
    return state.tables
      .filter((t) => zone === 'all' || t.zone === zone)
      .map((table) => {
        const booking = findTableConflict({ tableId: table.id, date, timeSlot });
        let status = 'available';
        let unavailableReason = null;

        if (booking) {
          status = 'booked';
          unavailableReason = `Đã có đặt chỗ (${booking.code})`;
        } else if (table.capacity < guestCount) {
          status = 'too_small';
          unavailableReason = `Sức chứa tối đa ${table.capacity} khách`;
        }

        return {
          ...table,
          status,
          unavailableReason,
          bookingCode: booking ? booking.code : null,
          bookingStatus: booking ? booking.status : null,
          bookedBy: booking ? booking.customerName : null,
          bookedGuests: booking ? booking.guests : null,
        };
      });
  }

  function calculateDeposit({ table, preOrderItems = [] }) {
    const tableDeposit = table ? table.depositBase : 200000;
    const normalizedItems = [];
    let preOrderTotal = 0;

    for (const item of preOrderItems) {
      const qty = Math.max(0, Number(item.quantity) || 0);
      if (!qty) continue;
      const menu = state.menuItems.find((m) => m.id === (item.menuId || item.id));
      if (!menu) continue;
      preOrderTotal += menu.price * qty;
      normalizedItems.push({
        menuId: menu.id,
        name: menu.name,
        price: menu.price,
        quantity: qty,
        prepMinutes: menu.prepMinutes || 15,
      });
    }

    const preOrderDeposit = Math.round(preOrderTotal * 0.3);
    return {
      normalizedItems,
      preOrderTotal,
      tableDeposit,
      preOrderDeposit,
      depositAmount: tableDeposit + preOrderDeposit,
    };
  }

  function createReservation(payload) {
    const {
      customerName,
      phone,
      email = '',
      date,
      timeSlot,
      guests,
      tableId,
      occasion = '',
      note = '',
      preOrderItems = [],
      paymentMethod = 'VietQR',
      markDepositPaid = false,
      source = 'web',
    } = payload || {};

    if (!customerName?.trim() || !phone?.trim()) {
      throw new Error('Vui lòng nhập đầy đủ họ tên và số điện thoại.');
    }
    if (!date || !timeSlot) {
      throw new Error('Vui lòng chọn ngày và khung giờ dùng bữa.');
    }
    const guestCount = Number(guests) || 2;
    const table = getTableById(tableId);
    if (!table) throw new Error('Không tìm thấy bàn đã chọn.');
    if (table.capacity < guestCount) {
      throw new Error(`Bàn ${table.code} chỉ phục vụ tối đa ${table.capacity} khách.`);
    }

    const conflict = findTableConflict({ tableId: table.id, date, timeSlot });
    if (conflict) {
      const err = new Error(
        `Bàn ${table.code} đã có khách đặt vào khung giờ ${timeSlot} ngày ${date}. Vui lòng chọn bàn hoặc khung giờ khác để tránh trùng bàn.`
      );
      err.status = 409;
      err.code = 'TABLE_CONFLICT';
      throw err;
    }

    const calc = calculateDeposit({ table, preOrderItems });
    const code = generateCode('MN');

    const reservation = {
      id: `res-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      code,
      customerName: customerName.trim(),
      phone: phone.replace(/\s+/g, ''),
      email: email.trim(),
      date,
      timeSlot,
      guests: guestCount,
      tableId: table.id,
      tableCode: table.code,
      zoneLabel: table.zoneLabel,
      occasion: occasion.trim(),
      note: note.trim(),
      preOrderItems: calc.normalizedItems,
      preOrderTotal: calc.preOrderTotal,
      tableDeposit: calc.tableDeposit,
      preOrderDeposit: calc.preOrderDeposit,
      depositAmount: calc.depositAmount,
      depositPaid: Boolean(markDepositPaid),
      paymentMethod,
      paymentRef: `${paymentMethod.toUpperCase().slice(0, 3)}-${code.replace('-', '')}`,
      status: markDepositPaid ? 'confirmed' : 'pending_deposit',
      source,
      createdAt: new Date().toISOString(),
    };

    state.reservations.unshift(reservation);
    save();
    return reservation;
  }

  function lookupReservation({ code, phone }) {
    const cleanCode = String(code || '').trim().toUpperCase();
    const cleanPhone = String(phone || '').replace(/\s+/g, '');
    return state.reservations.find((r) => {
      const codeMatch = r.code.toUpperCase() === cleanCode;
      if (!cleanPhone) return codeMatch;
      return codeMatch && r.phone.replace(/\s+/g, '') === cleanPhone;
    });
  }

  function updateReservation(id, updates) {
    const idx = state.reservations.findIndex((r) => r.id === id || r.code === id);
    if (idx === -1) throw new Error('Không tìm thấy đơn đặt chỗ.');

    const current = state.reservations[idx];
    const nextTableId = updates.tableId || current.tableId;
    const nextDate = updates.date || current.date;
    const nextTimeSlot = updates.timeSlot || current.timeSlot;
    const nextStatus = updates.status || current.status;
    const nextGuests = updates.guests !== undefined ? Number(updates.guests) : current.guests;

    const table = getTableById(nextTableId);
    if (!table) throw new Error('Không tìm thấy bàn mới.');
    if (table.capacity < nextGuests) {
      throw new Error(`Bàn ${table.code} chỉ có ${table.capacity} chỗ, không đủ cho ${nextGuests} khách.`);
    }

    if (ACTIVE_BOOKING_STATUSES.has(nextStatus)) {
      const conflict = findTableConflict({
        tableId: table.id,
        date: nextDate,
        timeSlot: nextTimeSlot,
        excludeReservationId: current.id,
      });
      if (conflict) {
        const err = new Error(
          `Không thể cập nhật: Bàn ${table.code} đã bị trùng với đơn ${conflict.code} lúc ${nextTimeSlot} ngày ${nextDate}.`
        );
        err.status = 409;
        err.code = 'TABLE_CONFLICT';
        throw err;
      }
    }

    const updated = {
      ...current,
      ...updates,
      tableId: table.id,
      tableCode: table.code,
      zoneLabel: table.zoneLabel,
      date: nextDate,
      timeSlot: nextTimeSlot,
      guests: nextGuests,
      status: nextStatus,
      updatedAt: new Date().toISOString(),
    };

    if (updates.depositPaid === true && current.status === 'pending_deposit' && !updates.status) {
      updated.status = 'confirmed';
    }

    state.reservations[idx] = updated;
    save();
    return updated;
  }

  function confirmDeposit(idOrCode, paymentMethod) {
    const found = state.reservations.find((r) => r.id === idOrCode || r.code === idOrCode);
    if (!found) throw new Error('Không tìm thấy đơn đặt bàn để xác nhận cọc.');
    return updateReservation(found.id, {
      depositPaid: true,
      paymentMethod: paymentMethod || found.paymentMethod || 'VietQR',
      status: found.status === 'pending_deposit' ? 'confirmed' : found.status,
      depositPaidAt: new Date().toISOString(),
    });
  }

  function createEvent(payload) {
    const {
      customerName,
      phone,
      email = '',
      eventType,
      packageId = 'pkg-intimate',
      date,
      timeSlot = '18:30',
      guests,
      zonePreference = 'Phòng VIP',
      decorationNote = '',
    } = payload || {};

    if (!customerName?.trim() || !phone?.trim() || !date) {
      throw new Error('Vui lòng nhập đầy đủ họ tên, số điện thoại và ngày tổ chức tiệc.');
    }

    const guestCount = Math.max(8, Math.min(56, Number(guests) || 12));
    const pkg = state.eventPackages.find((p) => p.id === packageId) || state.eventPackages[0];
    const estimatedTotal = pkg.pricePerGuest * guestCount;
    const depositRequired = Math.round((estimatedTotal * pkg.depositPercent) / 100);

    const eventBooking = {
      id: `evt-${Date.now()}`,
      code: generateCode('EV'),
      customerName: customerName.trim(),
      phone: phone.replace(/\s+/g, ''),
      email: email.trim(),
      eventType: eventType || pkg.name,
      packageId: pkg.id,
      date,
      timeSlot,
      guests: guestCount,
      zonePreference,
      estimatedTotal,
      depositRequired,
      decorationNote: decorationNote.trim(),
      status: 'pending',
      createdAt: new Date().toISOString(),
    };

    state.events.unshift(eventBooking);
    save();
    return eventBooking;
  }

  function updateEventStatus(id, status) {
    const idx = state.events.findIndex((e) => e.id === id || e.code === id);
    if (idx === -1) throw new Error('Không tìm thấy yêu cầu đặt tiệc.');
    state.events[idx] = { ...state.events[idx], status, updatedAt: new Date().toISOString() };
    save();
    return state.events[idx];
  }

  function createReview(payload) {
    const {
      customerName,
      reservationCode = '',
      rating,
      foodRating,
      spaceRating,
      serviceRating,
      favoriteDish = '',
      comment,
    } = payload || {};

    if (!customerName?.trim() || !comment?.trim()) {
      throw new Error('Vui lòng nhập tên và nội dung đánh giá.');
    }

    const cleanCode = reservationCode.trim().toUpperCase();
    const matchedRes = cleanCode
      ? state.reservations.find((r) => r.code.toUpperCase() === cleanCode)
      : null;

    const mainRating = Math.min(5, Math.max(1, Number(rating) || 5));
    const review = {
      id: `rev-${Date.now()}`,
      customerName: customerName.trim(),
      reservationCode: cleanCode,
      verified: Boolean(matchedRes),
      rating: mainRating,
      foodRating: Math.min(5, Math.max(1, Number(foodRating) || mainRating)),
      spaceRating: Math.min(5, Math.max(1, Number(spaceRating) || mainRating)),
      serviceRating: Math.min(5, Math.max(1, Number(serviceRating) || mainRating)),
      favoriteDish: favoriteDish.trim(),
      comment: comment.trim(),
      createdAt: new Date().toISOString(),
    };

    state.reviews.unshift(review);
    save();
    return review;
  }

  function toggleMenuAvailability(menuId, available) {
    const idx = state.menuItems.findIndex((m) => m.id === menuId);
    if (idx === -1) throw new Error('Không tìm thấy món ăn.');
    state.menuItems[idx] = { ...state.menuItems[idx], available: Boolean(available) };
    save();
    return state.menuItems[idx];
  }

  function getKitchenPrep(date) {
    const relevant = state.reservations.filter(
      (r) =>
        (!date || date === 'all' || r.date === date) &&
        ACTIVE_BOOKING_STATUSES.has(r.status) &&
        r.preOrderItems?.length > 0
    );

    const bySlotMap = new Map();
    const summaryMap = new Map();

    for (const res of relevant) {
      if (!bySlotMap.has(res.timeSlot)) {
        bySlotMap.set(res.timeSlot, {
          timeSlot: res.timeSlot,
          reservationsCount: 0,
          totalDishes: 0,
          items: [],
          orders: [],
        });
      }
      const slotGroup = bySlotMap.get(res.timeSlot);
      slotGroup.reservationsCount += 1;
      slotGroup.orders.push({
        code: res.code,
        tableCode: res.tableCode,
        customerName: res.customerName,
        guests: res.guests,
        status: res.status,
        note: res.note,
        items: res.preOrderItems,
      });

      for (const item of res.preOrderItems) {
        slotGroup.totalDishes += item.quantity;
        const existingSlotItem = slotGroup.items.find((i) => i.menuId === item.menuId);
        if (existingSlotItem) {
          existingSlotItem.quantity += item.quantity;
          existingSlotItem.tables.push(res.tableCode);
        } else {
          slotGroup.items.push({
            menuId: item.menuId,
            name: item.name,
            quantity: item.quantity,
            tables: [res.tableCode],
          });
        }

        const prevSummary = summaryMap.get(item.menuId) || {
          menuId: item.menuId,
          name: item.name,
          quantity: 0,
          revenue: 0,
        };
        prevSummary.quantity += item.quantity;
        prevSummary.revenue += item.price * item.quantity;
        summaryMap.set(item.menuId, prevSummary);
      }
    }

    return {
      date: date || 'all',
      slots: [...bySlotMap.values()].sort((a, b) => a.timeSlot.localeCompare(b.timeSlot)),
      summary: [...summaryMap.values()].sort((a, b) => b.quantity - a.quantity),
    };
  }

  function getReports() {
    const all = state.reservations;
    const totalReservations = all.length;
    const confirmedCount = all.filter((r) => ['confirmed', 'checked_in', 'completed'].includes(r.status)).length;
    const pendingCount = all.filter((r) => r.status === 'pending_deposit').length;
    const noShowCount = all.filter((r) => r.status === 'no_show').length;
    const cancelledCount = all.filter((r) => r.status === 'cancelled').length;
    const chatbotCount = all.filter((r) => r.source === 'chatbot').length;

    const totalDepositCollected = all
      .filter((r) => r.depositPaid)
      .reduce((sum, r) => sum + (r.depositAmount || 0), 0);

    const totalPreOrderRevenue = all
      .filter((r) => r.status !== 'cancelled')
      .reduce((sum, r) => sum + (r.preOrderTotal || 0), 0);

    const totalGuests = all
      .filter((r) => !['cancelled', 'no_show'].includes(r.status))
      .reduce((sum, r) => sum + (r.guests || 0), 0);

    const resolvedTotal = confirmedCount + noShowCount;
    const showUpRate = resolvedTotal > 0 ? Math.round((confirmedCount / resolvedTotal) * 100) : 100;
    const noShowRate = resolvedTotal > 0 ? Math.round((noShowCount / resolvedTotal) * 100) : 0;

    const dailyMap = new Map();
    for (let i = -5; i <= 1; i++) {
      const d = new Date();
      d.setDate(d.getDate() + i);
      const iso = formatDateISO(d);
      dailyMap.set(iso, {
        date: iso,
        label: `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`,
        bookings: 0,
        guests: 0,
        revenue: 0,
        deposits: 0,
      });
    }
    for (const r of all) {
      if (dailyMap.has(r.date) && r.status !== 'cancelled') {
        const entry = dailyMap.get(r.date);
        entry.bookings += 1;
        entry.guests += r.guests || 0;
        entry.revenue += r.preOrderTotal || 0;
        if (r.depositPaid) entry.deposits += r.depositAmount || 0;
      }
    }

    const slotCounts = {};
    for (const r of all) {
      if (r.status === 'cancelled') continue;
      slotCounts[r.timeSlot] = (slotCounts[r.timeSlot] || 0) + 1;
    }

    const zoneStats = [
      { zone: 'Sảnh chính', count: 0, revenue: 0 },
      { zone: 'Sân vườn', count: 0, revenue: 0 },
      { zone: 'Phòng VIP', count: 0, revenue: 0 },
    ];
    for (const r of all) {
      if (r.status === 'cancelled') continue;
      const z = zoneStats.find((item) => item.zone === r.zoneLabel);
      if (z) {
        z.count += 1;
        z.revenue += r.preOrderTotal || 0;
      }
    }

    const dishMap = new Map();
    for (const r of all) {
      if (r.status === 'cancelled') continue;
      for (const item of r.preOrderItems || []) {
        const prev = dishMap.get(item.menuId) || {
          menuId: item.menuId,
          name: item.name,
          quantity: 0,
          revenue: 0,
        };
        prev.quantity += item.quantity;
        prev.revenue += item.price * item.quantity;
        dishMap.set(item.menuId, prev);
      }
    }

    const avgRating =
      state.reviews.length > 0
        ? Number((state.reviews.reduce((s, r) => s + r.rating, 0) / state.reviews.length).toFixed(1))
        : 5.0;

    return {
      kpis: {
        totalReservations,
        confirmedCount,
        pendingCount,
        noShowCount,
        cancelledCount,
        chatbotCount,
        totalGuests,
        totalDepositCollected,
        totalPreOrderRevenue,
        showUpRate,
        noShowRate,
        eventsCount: state.events.length,
        avgRating,
      },
      daily: [...dailyMap.values()],
      byTimeSlot: Object.entries(slotCounts)
        .map(([timeSlot, count]) => ({ timeSlot, count }))
        .sort((a, b) => a.timeSlot.localeCompare(b.timeSlot)),
      byZone: zoneStats,
      topDishes: [...dishMap.values()].sort((a, b) => b.quantity - a.quantity).slice(0, 6),
    };
  }

  return {
    getState: () => state,
    reset,
    getTableById,
    getTableAvailability,
    calculateDeposit,
    createReservation,
    lookupReservation,
    updateReservation,
    confirmDeposit,
    createEvent,
    updateEventStatus,
    createReview,
    toggleMenuAvailability,
    getKitchenPrep,
    getReports,
  };
}

const localStore = createBrowserStore();

export const localApi = {
  resetLocalData: () => localStore.reset(),

  bootstrap: async () => {
    const state = localStore.getState();
    return {
      restaurant: RESTAURANT_INFO,
      timeSlots: TIME_SLOTS,
      tables: state.tables,
      menuCategories: state.menuCategories,
      menuItems: state.menuItems,
      eventPackages: state.eventPackages,
      today: formatDateISO(new Date()),
      chatbotTools: CHATBOT_TOOL_DECLARATIONS.map((t) => ({ name: t.name, description: t.description })),
    };
  },

  getAvailability: async ({ date, timeSlot, guests = 2, zone = 'all' }) => {
    const targetDate = date || formatDateISO(new Date());
    const targetSlot = timeSlot || '19:30';
    const tables = localStore.getTableAvailability({ date: targetDate, timeSlot: targetSlot, guests, zone });
    return {
      date: targetDate,
      timeSlot: targetSlot,
      guests,
      zone,
      totalTables: tables.length,
      availableCount: tables.filter((t) => t.status === 'available').length,
      bookedCount: tables.filter((t) => t.status === 'booked').length,
      tables,
    };
  },

  getReservations: async ({ date = 'all', status = 'all', search = '' } = {}) => {
    let list = localStore.getState().reservations;
    if (date && date !== 'all') list = list.filter((r) => r.date === date);
    if (status && status !== 'all') list = list.filter((r) => r.status === status);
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
    return { reservations: list };
  },

  createReservation: async (payload) => localStore.createReservation(payload),

  lookupReservation: async ({ code, phone = '' }) => {
    const found = localStore.lookupReservation({ code, phone });
    if (!found) {
      throw new Error('Không tìm thấy thông tin đặt chỗ khớp với mã và số điện thoại đã nhập.');
    }
    return found;
  },

  updateReservation: async (id, payload) => localStore.updateReservation(id, payload),
  payDeposit: async (id, paymentMethod = 'VietQR') => localStore.confirmDeposit(id, paymentMethod),
  toggleMenuAvailability: async (id, available) => localStore.toggleMenuAvailability(id, available),
  getKitchenPrep: async (date = 'all') => localStore.getKitchenPrep(date),

  getEvents: async () => {
    const state = localStore.getState();
    return { packages: state.eventPackages, events: state.events };
  },

  createEvent: async (payload) => localStore.createEvent(payload),
  updateEventStatus: async (id, status) => localStore.updateEventStatus(id, status),

  getReviews: async () => {
    const reviews = localStore.getState().reviews;
    const count = reviews.length;
    const avg = count ? Number((reviews.reduce((s, r) => s + r.rating, 0) / count).toFixed(1)) : 5.0;
    const avgFood = count ? Number((reviews.reduce((s, r) => s + (r.foodRating || r.rating), 0) / count).toFixed(1)) : 5.0;
    const avgSpace = count ? Number((reviews.reduce((s, r) => s + (r.spaceRating || r.rating), 0) / count).toFixed(1)) : 5.0;
    const avgService = count ? Number((reviews.reduce((s, r) => s + (r.serviceRating || r.rating), 0) / count).toFixed(1)) : 5.0;
    const distribution = [5, 4, 3, 2, 1].map((star) => ({
      star,
      count: reviews.filter((r) => r.rating === star).length,
    }));
    return { summary: { count, avg, avgFood, avgSpace, avgService, distribution }, reviews };
  },

  createReview: async (payload) => localStore.createReview(payload),
  getReports: async () => localStore.getReports(),

  sendChat: async ({ message, history = [], context = {} }) => {
    return handleChatMessage({ store: localStore, message, history, context });
  },
};
