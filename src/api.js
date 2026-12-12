import { localApi } from './localEngine.js';

const API_BASE = '/api';

let currentMode = 'detecting'; // 'detecting' | 'server' | 'standalone'
let detectPromise = null;
const modeListeners = new Set();

function setMode(nextMode) {
  if (currentMode === nextMode) return;
  currentMode = nextMode;
  for (const listener of modeListeners) {
    try {
      listener(currentMode);
    } catch {
      // ignore listener errors
    }
  }
}

export function getConnectionMode() {
  return currentMode;
}

export function subscribeConnectionMode(listener) {
  modeListeners.add(listener);
  return () => modeListeners.delete(listener);
}

export async function detectServerConnection(force = false) {
  if (!force && currentMode !== 'detecting') return currentMode;
  if (!force && detectPromise) return detectPromise;

  // Mở trực tiếp bằng file:// luôn dùng chế độ độc lập
  if (typeof window !== 'undefined' && window.location?.protocol === 'file:') {
    setMode('standalone');
    return 'standalone';
  }

  detectPromise = (async () => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 1600);
    try {
      const res = await fetch(`${API_BASE}/health`, {
        method: 'GET',
        signal: controller.signal,
        headers: { Accept: 'application/json' },
      });
      const contentType = res.headers.get('content-type') || '';
      if (res.ok && contentType.includes('application/json')) {
        const json = await res.json();
        if (json?.ok) {
          setMode('server');
          return 'server';
        }
      }
      setMode('standalone');
      return 'standalone';
    } catch {
      setMode('standalone');
      return 'standalone';
    } finally {
      clearTimeout(timer);
      detectPromise = null;
    }
  })();

  return detectPromise;
}

export function switchConnectionMode(targetMode) {
  if (targetMode === 'standalone') {
    setMode('standalone');
    return Promise.resolve('standalone');
  }
  return detectServerConnection(true);
}

async function serverRequest(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });

  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    const err = new Error('NON_JSON_SERVER_RESPONSE');
    err.isNetworkFallback = true;
    throw err;
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status >= 502 && res.status <= 504) {
      const err = new Error('SERVER_UNAVAILABLE');
      err.isNetworkFallback = true;
      throw err;
    }
    const err = new Error(data.error || 'Đã xảy ra lỗi xử lý yêu cầu.');
    err.status = res.status;
    err.code = data.code;
    throw err;
  }
  return data;
}

async function runWithFallback(serverFn, localFn) {
  const mode = await detectServerConnection();
  if (mode === 'standalone') {
    return localFn();
  }
  try {
    return await serverFn();
  } catch (err) {
    // Chỉ fallback khi mất kết nối server / proxy lỗi; giữ nguyên lỗi nghiệp vụ (400/404/409 trùng bàn)
    if (err?.isNetworkFallback || err?.name === 'TypeError' || err?.name === 'AbortError') {
      setMode('standalone');
      return localFn();
    }
    throw err;
  }
}

export const api = {
  resetLocalData: () => localApi.resetLocalData(),

  bootstrap: () =>
    runWithFallback(
      () => serverRequest('/bootstrap'),
      () => localApi.bootstrap()
    ),

  getAvailability: (params) => {
    const { date, timeSlot, guests, zone = 'all' } = params;
    const qs = new URLSearchParams({ date, timeSlot, guests: String(guests), zone });
    return runWithFallback(
      () => serverRequest(`/tables/availability?${qs.toString()}`),
      () => localApi.getAvailability(params)
    );
  },

  getReservations: (params = {}) => {
    const { date = 'all', status = 'all', search = '' } = params;
    const qs = new URLSearchParams({ date, status, search });
    return runWithFallback(
      () => serverRequest(`/reservations?${qs.toString()}`),
      () => localApi.getReservations(params)
    );
  },

  createReservation: (payload) =>
    runWithFallback(
      () => serverRequest('/reservations', { method: 'POST', body: JSON.stringify(payload) }),
      () => localApi.createReservation(payload)
    ),

  lookupReservation: (params) => {
    const { code, phone = '' } = params;
    const qs = new URLSearchParams({ code, phone });
    return runWithFallback(
      () => serverRequest(`/reservations/lookup?${qs.toString()}`),
      () => localApi.lookupReservation(params)
    );
  },

  updateReservation: (id, payload) =>
    runWithFallback(
      () => serverRequest(`/reservations/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
      () => localApi.updateReservation(id, payload)
    ),

  payDeposit: (id, paymentMethod = 'VietQR') =>
    runWithFallback(
      () =>
        serverRequest(`/reservations/${id}/pay-deposit`, {
          method: 'POST',
          body: JSON.stringify({ paymentMethod }),
        }),
      () => localApi.payDeposit(id, paymentMethod)
    ),

  toggleMenuAvailability: (id, available) =>
    runWithFallback(
      () => serverRequest(`/menu/${id}`, { method: 'PATCH', body: JSON.stringify({ available }) }),
      () => localApi.toggleMenuAvailability(id, available)
    ),

  getKitchenPrep: (date = 'all') =>
    runWithFallback(
      () => serverRequest(`/kitchen/prep?date=${encodeURIComponent(date)}`),
      () => localApi.getKitchenPrep(date)
    ),

  getEvents: () =>
    runWithFallback(
      () => serverRequest('/events'),
      () => localApi.getEvents()
    ),

  createEvent: (payload) =>
    runWithFallback(
      () => serverRequest('/events', { method: 'POST', body: JSON.stringify(payload) }),
      () => localApi.createEvent(payload)
    ),

  updateEventStatus: (id, status) =>
    runWithFallback(
      () => serverRequest(`/events/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) }),
      () => localApi.updateEventStatus(id, status)
    ),

  getReviews: () =>
    runWithFallback(
      () => serverRequest('/reviews'),
      () => localApi.getReviews()
    ),

  createReview: (payload) =>
    runWithFallback(
      () => serverRequest('/reviews', { method: 'POST', body: JSON.stringify(payload) }),
      () => localApi.createReview(payload)
    ),

  getReports: () =>
    runWithFallback(
      () => serverRequest('/reports'),
      () => localApi.getReports()
    ),

  sendChat: (payload) =>
    runWithFallback(
      () => serverRequest('/chat', { method: 'POST', body: JSON.stringify(payload) }),
      () => localApi.sendChat(payload)
    ),
};

export function formatVnd(amount) {
  return `${new Intl.NumberFormat('vi-VN').format(Number(amount) || 0)} ₫`;
}

export function formatDateVi(iso) {
  if (!iso) return '—';
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return iso;
  const dateObj = new Date(y, m - 1, d);
  const days = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
  return `${days[dateObj.getDay()]}, ${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}/${y}`;
}

export const STATUS_META = {
  pending_deposit: { label: 'Chờ thanh toán cọc', tone: 'amber' },
  confirmed: { label: 'Đã xác nhận', tone: 'emerald' },
  checked_in: { label: 'Khách đang dùng bữa', tone: 'blue' },
  completed: { label: 'Hoàn tất', tone: 'slate' },
  no_show: { label: 'Không đến (No-show)', tone: 'rose' },
  cancelled: { label: 'Đã hủy', tone: 'muted' },
};
