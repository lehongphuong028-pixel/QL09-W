import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Armchair,
  ArrowRight,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  LayoutDashboard,
  Menu as MenuIcon,
  Minus,
  Plus,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import {
  api,
  formatVnd,
  getConnectionMode,
  subscribeConnectionMode,
  switchConnectionMode,
} from './api.js';
import BrandLogo from './components/BrandLogo.jsx';
import FloorPlanSection from './components/FloorPlanSection.jsx';
import MenuSection from './components/MenuSection.jsx';
import BookingModal from './components/BookingModal.jsx';
import LookupSection from './components/LookupSection.jsx';
import EventsSection from './components/EventsSection.jsx';
import ReviewsSection from './components/ReviewsSection.jsx';
import AboutFooter from './components/AboutFooter.jsx';
import ChatbotWidget from './components/ChatbotWidget.jsx';
import AdminDashboard from './components/AdminDashboard.jsx';

const HERO_SLIDES = [
  {
    src: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1300&q=85',
    alt: 'Không gian sảnh chính Mộc Nhiên Dining ấm cúng ánh đèn vàng',
    badge: 'Ánh sáng tự nhiên · Không gian riêng tư',
  },
  {
    src: 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=1300&q=85',
    alt: 'Nghệ thuật trình bày món ăn theo mùa tại Mộc Nhiên Dining',
    badge: 'Thực đơn theo mùa · Trình bày tinh tế',
  },
  {
    src: 'https://images.unsplash.com/photo-1552566626-52f8b828add9?auto=format&fit=crop&w=1300&q=85',
    alt: 'Bàn tiệc tối sang trọng dành cho gia đình và đối tác',
    badge: 'Phòng VIP cách âm · Tiệc & Đối tác',
  },
  {
    src: 'https://images.unsplash.com/photo-1559339352-11d035aa65de?auto=format&fit=crop&w=1300&q=85',
    alt: 'Sân vườn nhiệt đới và quầy bar trung tâm Mộc Nhiên Dining',
    badge: 'Sân vườn xanh mát · Quầy Bar trung tâm',
  },
];

export default function App() {
  const [view, setView] = useState('customer'); // 'customer' | 'admin'
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [heroSlide, setHeroSlide] = useState(0);

  // Bootstrap data
  const [today, setToday] = useState(() => new Date().toISOString().slice(0, 10));
  const [timeSlots, setTimeSlots] = useState([]);
  const [menuCategories, setMenuCategories] = useState([]);
  const [menuItems, setMenuItems] = useState([]);
  const [eventPackages, setEventPackages] = useState([]);
  const [reviewsData, setReviewsData] = useState(null);

  // Booking search state
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [timeSlot, setTimeSlot] = useState('19:30');
  const [guests, setGuests] = useState(2);
  const [zoneFilter, setZoneFilter] = useState('all');

  // Availability & selection
  const [tables, setTables] = useState([]);
  const [loadingTables, setLoadingTables] = useState(false);
  const [selectedTableId, setSelectedTableId] = useState(null);
  const [preOrderMap, setPreOrderMap] = useState({});

  // Modal & status state
  const [bookingModalOpen, setBookingModalOpen] = useState(false);
  const [pendingReservationForModal, setPendingReservationForModal] = useState(null);
  const [toast, setToast] = useState('');
  const [connectionMode, setConnectionMode] = useState(() => getConnectionMode());

  useEffect(() => subscribeConnectionMode(setConnectionMode), []);

  // Auto-advance Hero Slideshow every 4.8s
  useEffect(() => {
    if (view !== 'customer') return undefined;
    const timer = setInterval(() => {
      setHeroSlide((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 4800);
    return () => clearInterval(timer);
  }, [view]);

  // Smooth scroll reveal observer for sections
  useEffect(() => {
    if (view !== 'customer' || typeof IntersectionObserver === 'undefined') return undefined;
    const nodes = document.querySelectorAll('.reveal-section');
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -40px 0px' }
    );
    nodes.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [view]);

  const showToast = useCallback((msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  }, []);

  const loadBootstrap = useCallback(async () => {
    const [boot, rev] = await Promise.all([api.bootstrap(), api.getReviews()]);
    setToday(boot.today);
    setDate((prev) => prev || boot.today);
    setTimeSlots(boot.timeSlots || []);
    setMenuCategories(boot.menuCategories || []);
    setMenuItems(boot.menuItems || []);
    setEventPackages(boot.eventPackages || []);
    setReviewsData(rev);
  }, []);

  const loadAvailability = useCallback(
    async (override = {}) => {
      const targetDate = override.date || date;
      const targetSlot = override.timeSlot || timeSlot;
      const targetGuests = override.guests || guests;
      setLoadingTables(true);
      try {
        const res = await api.getAvailability({
          date: targetDate,
          timeSlot: targetSlot,
          guests: targetGuests,
          zone: 'all',
        });
        setTables(res.tables || []);
        setSelectedTableId((prevId) => {
          if (!prevId) return null;
          const stillAvail = (res.tables || []).find((t) => t.id === prevId && t.status === 'available');
          return stillAvail ? prevId : null;
        });
      } finally {
        setLoadingTables(false);
      }
    },
    [date, timeSlot, guests]
  );

  const loadReviews = useCallback(async () => {
    const rev = await api.getReviews();
    setReviewsData(rev);
  }, []);

  useEffect(() => {
    loadBootstrap();
  }, [loadBootstrap]);

  useEffect(() => {
    if (date && timeSlot) {
      loadAvailability();
    }
  }, [date, timeSlot, guests, loadAvailability]);

  // Realtime SSE sync across open browser tabs (chỉ bật khi đang nối Server API)
  useEffect(() => {
    if (connectionMode !== 'server' || typeof EventSource === 'undefined') return undefined;
    let source;
    try {
      source = new EventSource('/api/stream');
      source.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data);
          if (payload.type && payload.type !== 'connected') {
            loadAvailability();
            if (payload.type === 'menu_updated') loadBootstrap();
          }
        } catch {
          // ignore keepalive parse errors
        }
      };
      source.onerror = () => {
        source?.close();
      };
    } catch {
      // ignore if EventSource unsupported
    }
    return () => source?.close();
  }, [connectionMode, loadAvailability, loadBootstrap]);

  async function handleToggleConnectionMode() {
    if (connectionMode === 'server') {
      await switchConnectionMode('standalone');
      await loadBootstrap();
      await loadAvailability();
      showToast('Đã chuyển sang chế độ Độc lập (không cần server, lưu trên trình duyệt).');
    } else {
      const next = await switchConnectionMode('server');
      await loadBootstrap();
      await loadAvailability();
      if (next === 'server') {
        showToast('Đã kết nối thành công với Server API!');
      } else {
        showToast('Chưa phát hiện Server chạy ở cổng 3001 — tiếp tục chạy mượt ở chế độ Độc lập.');
      }
    }
  }

  const selectedTable = useMemo(
    () => tables.find((t) => t.id === selectedTableId && t.status === 'available') || null,
    [tables, selectedTableId]
  );

  const availableTables = useMemo(
    () => tables.filter((t) => t.status === 'available'),
    [tables]
  );

  const preOrderStats = useMemo(() => {
    let count = 0;
    let subtotal = 0;
    for (const [id, qty] of Object.entries(preOrderMap)) {
      if (!qty) continue;
      const item = menuItems.find((m) => m.id === id);
      if (item) {
        count += qty;
        subtotal += item.price * qty;
      }
    }
    return { count, subtotal };
  }, [preOrderMap, menuItems]);

  function handleChangeDishQty(dishId, nextQty) {
    setPreOrderMap((prev) => {
      const next = { ...prev };
      if (nextQty <= 0) delete next[dishId];
      else next[dishId] = nextQty;
      return next;
    });
  }

  function handleSearchSubmit(e) {
    e.preventDefault();
    loadAvailability();
    const el = document.getElementById('so-do-ban');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  }

  function openNewBookingModal() {
    setPendingReservationForModal(null);
    setBookingModalOpen(true);
  }

  function handlePayDepositModal(reservation) {
    setPendingReservationForModal(reservation);
    setBookingModalOpen(true);
  }

  function handleBookingCompleted(reservation, isPaid) {
    loadAvailability();
    if (isPaid) {
      setPreOrderMap({});
      setSelectedTableId(null);
      showToast(`Đặt bàn thành công! Mã giữ chỗ ${reservation.code} tại bàn ${reservation.tableCode}.`);
    }
  }

  function handleSyncFilterFromBot(payload) {
    if (payload.refreshOnly) {
      loadAvailability();
      return;
    }
    if (payload.date) setDate(payload.date);
    if (payload.timeSlot) setTimeSlot(payload.timeSlot);
    if (payload.guests) setGuests(payload.guests);
    if (payload.zone) setZoneFilter(payload.zone);
    loadAvailability(payload);
  }

  return (
    <div>
      {/* Sticky Header */}
      <header className="site-header">
        <div className="container header-inner">
          <a
            href="#top"
            onClick={(e) => {
              if (view !== 'customer') {
                e.preventDefault();
                setView('customer');
              }
            }}
          >
            <BrandLogo />
          </a>

          {view === 'customer' && (
            <nav className="main-nav" aria-label="Điều hướng chính">
              <a href="#so-do-ban" className="nav-link">Sơ đồ bàn</a>
              <a href="#thuc-don" className="nav-link">Thực đơn</a>
              <a href="#tra-cuu" className="nav-link">Tra cứu đặt chỗ</a>
              <a href="#dat-tiec" className="nav-link">Đặt tiệc</a>
              <a href="#danh-gia" className="nav-link">Đánh giá</a>
            </nav>
          )}

          <div className="header-actions">
            <button
              type="button"
              className="mode-pill"
              onClick={handleToggleConnectionMode}
              title={
                connectionMode === 'server'
                  ? 'Đang kết nối Server API — bấm để chuyển sang chế độ Độc lập (không cần server)'
                  : 'Đang chạy Độc lập không cần server — bấm để thử kết nối lại Server API'
              }
            >
              <span
                className="mode-dot"
                style={{ background: connectionMode === 'server' ? '#10b981' : '#cfa556' }}
              />
              <span>{connectionMode === 'server' ? 'Server API' : 'Độc lập'}</span>
            </button>

            <button
              type="button"
              className={view === 'admin' ? 'btn-dark header-btn' : 'btn-outline header-btn'}
              onClick={() => setView((v) => (v === 'admin' ? 'customer' : 'admin'))}
            >
              <LayoutDashboard size={15} />
              <span>{view === 'admin' ? 'Trang Khách hàng' : 'Quản lý & Bếp'}</span>
            </button>

            {view === 'customer' && (
              <a href="#dat-ban" className="btn-gold header-btn">
                <CalendarDays size={15} />
                <span>Đặt bàn ngay</span>
              </a>
            )}

            {view === 'customer' && (
              <button
                type="button"
                className="icon-btn mobile-menu-btn"
                onClick={() => setMobileNavOpen((o) => !o)}
                aria-label="Mở điều hướng"
              >
                {mobileNavOpen ? <X size={18} /> : <MenuIcon size={18} />}
              </button>
            )}
          </div>
        </div>

        {view === 'customer' && mobileNavOpen && (
          <div className="mobile-drawer">
            {[
              ['#so-do-ban', 'Sơ đồ bàn'],
              ['#thuc-don', 'Thực đơn đặt trước'],
              ['#tra-cuu', 'Tra cứu đặt chỗ'],
              ['#dat-tiec', 'Đặt tiệc & Sự kiện'],
              ['#danh-gia', 'Đánh giá nhà hàng'],
              ['#ve-nha-hang', 'Về nhà hàng'],
            ].map(([href, label]) => (
              <a
                key={href}
                href={href}
                style={{ padding: '6px 0', fontWeight: 600, fontSize: 14 }}
                onClick={() => setMobileNavOpen(false)}
              >
                {label}
              </a>
            ))}
          </div>
        )}
      </header>

      {/* Toast Notification */}
      {toast && (
        <div role="status" className="toast-pill">
          {toast}
        </div>
      )}

      {/* ADMIN VIEW */}
      {view === 'admin' ? (
        <AdminDashboard
          tables={tables}
          menuItems={menuItems}
          today={today}
          onBackToCustomer={() => setView('customer')}
          onDataChanged={() => {
            loadBootstrap();
            loadAvailability();
          }}
        />
      ) : (
        /* CUSTOMER VIEW */
        <>
          <main style={{ paddingBottom: 40 }}>
            {/* HERO SECTION WITH ANIMATED SLIDESHOW */}
            <section id="top" className="hero-section">
              <div className="hero-glow" aria-hidden="true" />
              <div className="container hero-inner">
                <div className="hero-grid">
                  <div className="hero-copy">
                    <p className="caps hero-stagger-1" style={{ color: 'var(--gold-ink)' }}>
                      QUẬN 1 · TP. HỒ CHÍ MINH
                    </p>
                    <h1 className="hero-title hero-stagger-2">
                      Bàn riêng cho <em>một buổi tối</em> hoàn hảo
                    </h1>
                    <p className="hero-desc hero-stagger-3">
                      Thực đơn theo mùa, bếp mở và mười bốn bàn giữa sảnh kính, sân vườn nhiệt đới và phòng VIP yên
                      tĩnh tại Mộc Nhiên Dining. Chọn bàn trực tiếp trên sơ đồ, đặt món trước &amp; đặt cọc giữ chỗ 24/7.
                    </p>
                    <ul className="hero-specs num hero-stagger-4">
                      <li>14 bàn · 56 chỗ</li>
                      <li>Đặt món trước &amp; cọc giữ bàn</li>
                      <li>11:30 – 23:00</li>
                    </ul>
                  </div>

                  {/* Animated Multi-Photo Ken Burns Slideshow */}
                  <div className="hero-photo-frame hero-stagger-3">
                    {HERO_SLIDES.map((slide, idx) => (
                      <img
                        key={slide.src}
                        src={slide.src}
                        alt={slide.alt}
                        className={`hero-slide-img ${idx === heroSlide ? 'active' : ''}`}
                      />
                    ))}
                    <div className="hero-photo-overlay" aria-hidden="true" />

                    <div className="hero-slide-footer">
                      <span key={heroSlide} className="hero-photo-badge">
                        <Sparkles size={14} style={{ color: 'var(--gold-ink)', flexShrink: 0 }} />
                        <span>{HERO_SLIDES[heroSlide].badge}</span>
                      </span>

                      <div className="hero-slide-controls" aria-label="Điều khiển ảnh trình chiếu">
                        <button
                          type="button"
                          className="hero-arrow-btn"
                          aria-label="Ảnh trước"
                          onClick={() => setHeroSlide((s) => (s - 1 + HERO_SLIDES.length) % HERO_SLIDES.length)}
                        >
                          <ChevronLeft size={15} />
                        </button>
                        <div className="hero-dots">
                          {HERO_SLIDES.map((_, i) => (
                            <button
                              key={i}
                              type="button"
                              aria-label={`Xem ảnh ${i + 1}`}
                              className={`hero-dot ${i === heroSlide ? 'active' : ''}`}
                              onClick={() => setHeroSlide(i)}
                            />
                          ))}
                        </div>
                        <button
                          type="button"
                          className="hero-arrow-btn"
                          aria-label="Ảnh tiếp theo"
                          onClick={() => setHeroSlide((s) => (s + 1) % HERO_SLIDES.length)}
                        >
                          <ChevronRight size={15} />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Overlapping Floating Booking Bar */}
              <div id="dat-ban" className="container booking-bar-wrap hero-stagger-4" style={{ scrollMarginTop: 88 }}>
                <form className="booking-bar" onSubmit={handleSearchSubmit}>
                  <div className="booking-field">
                    <label htmlFor="booking-date" className="caps-sm" style={{ color: 'var(--stone)', display: 'block' }}>
                      Chọn ngày
                    </label>
                    <div className="booking-input-row">
                      <CalendarDays size={16} style={{ color: 'var(--gold-ink)', flexShrink: 0 }} />
                      <input
                        id="booking-date"
                        type="date"
                        min={today}
                        className="num"
                        value={date}
                        onChange={(e) => setDate(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="booking-field">
                    <label htmlFor="booking-time" className="caps-sm" style={{ color: 'var(--stone)', display: 'block' }}>
                      Chọn khung giờ
                    </label>
                    <div className="booking-input-row">
                      <Clock size={16} style={{ color: 'var(--gold-ink)', flexShrink: 0 }} />
                      <select
                        id="booking-time"
                        className="num"
                        value={timeSlot}
                        onChange={(e) => setTimeSlot(e.target.value)}
                      >
                        {(timeSlots.length ? timeSlots : [{ id: '19:30', label: '19:30', period: 'Tối' }]).map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.label} ({s.period})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="booking-field">
                    <span className="caps-sm" style={{ color: 'var(--stone)', display: 'block' }}>
                      Số khách
                    </span>
                    <div className="guest-stepper">
                      <button
                        type="button"
                        className="stepper-btn"
                        aria-label="Giảm số khách"
                        disabled={guests <= 1}
                        onClick={() => setGuests((g) => Math.max(1, g - 1))}
                      >
                        <Minus size={14} />
                      </button>
                      <span className="num" style={{ fontSize: 16, fontWeight: 700, minWidth: 24, textAlign: 'center' }}>
                        {guests}
                      </span>
                      <button
                        type="button"
                        className="stepper-btn"
                        aria-label="Tăng số khách"
                        disabled={guests >= 8}
                        onClick={() => setGuests((g) => Math.min(8, g + 1))}
                      >
                        <Plus size={14} />
                      </button>
                      <span className="caps-sm" style={{ color: 'var(--stone)' }}>khách</span>
                    </div>
                  </div>

                  <div className="booking-submit-wrap">
                    <button type="submit" className="btn-gold">
                      <Search size={16} />
                      <span>Tìm bàn trống ({availableTables.length})</span>
                    </button>
                  </div>
                </form>
              </div>
            </section>

            {/* 01. SƠ ĐỒ BÀN */}
            <div className="reveal-section">
              <FloorPlanSection
                date={date}
                timeSlot={timeSlot}
                guests={guests}
                zoneFilter={zoneFilter}
                onZoneChange={setZoneFilter}
                tables={tables}
                loading={loadingTables}
                selectedTable={selectedTable}
                onSelectTable={(t) => setSelectedTableId(t.id)}
                onRefresh={() => loadAvailability()}
                onContinueBooking={openNewBookingModal}
              />
            </div>

            {/* 02. THỰC ĐƠN ĐẶT TRƯỚC */}
            <div className="reveal-section">
              <MenuSection
                categories={menuCategories}
                items={menuItems}
                preOrderMap={preOrderMap}
                onChangeQty={handleChangeDishQty}
              />
            </div>

            {/* 03. TRA CỨU ĐẶT CHỖ */}
            <div className="reveal-section">
              <LookupSection
                timeSlots={timeSlots}
                onPayDepositForReservation={handlePayDepositModal}
                onReservationMutated={() => loadAvailability()}
              />
            </div>

            {/* 04. ĐẶT TIỆC & SỰ KIỆN (MỨC TỐT) */}
            <div className="reveal-section">
              <EventsSection packages={eventPackages} defaultDate={today} />
            </div>

            {/* 05. ĐÁNH GIÁ NHÀ HÀNG (MỨC TỐT) */}
            <div className="reveal-section">
              <ReviewsSection reviewsData={reviewsData} onReviewCreated={loadReviews} />
            </div>
          </main>

          {/* 06. VỀ NHÀ HÀNG + CTA + FOOTER */}
          <div className="reveal-section">
            <AboutFooter onOpenAdmin={() => setView('admin')} />
          </div>

          {/* STICKY BOTTOM BOOKING DOCK */}
          <div className="booking-dock">
            <div className="container booking-dock-inner">
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                <span className="dock-icon-badge">
                  <Armchair size={17} />
                </span>
                <div style={{ minWidth: 0 }}>
                  <p className="dock-title">
                    {selectedTable
                      ? `Bàn ${selectedTable.code} · ${selectedTable.zoneLabel}`
                      : 'Chưa chọn vị trí bàn'}
                    {preOrderStats.count > 0 && (
                      <span style={{ color: 'var(--gold-ink)', marginLeft: 8 }} className="num">
                        · {preOrderStats.count} món ({formatVnd(preOrderStats.subtotal)})
                      </span>
                    )}
                  </p>
                  <p className="num dock-sub">
                    {timeSlot} · {date} · {guests} khách
                  </p>
                </div>
              </div>

              <button
                type="button"
                className="btn-gold btn-gold-rect"
                style={{ height: 42, padding: '0 22px', fontSize: 13.5 }}
                onClick={openNewBookingModal}
              >
                <span>Tiếp tục đặt bàn</span>
                <ArrowRight size={15} />
              </button>
            </div>
          </div>

          {/* BOOKING & DEPOSIT MODAL */}
          <BookingModal
            isOpen={bookingModalOpen}
            onClose={() => setBookingModalOpen(false)}
            date={date}
            timeSlot={timeSlot}
            guests={guests}
            selectedTable={selectedTable}
            availableTables={availableTables}
            onSelectTable={(t) => setSelectedTableId(t.id)}
            menuItems={menuItems}
            preOrderMap={preOrderMap}
            onChangeQty={handleChangeDishQty}
            existingPendingReservation={pendingReservationForModal}
            onBookingCompleted={handleBookingCompleted}
          />

          {/* AI CHATBOT WIDGET */}
          <ChatbotWidget
            bookingContext={{ date, timeSlot, guests }}
            onSyncFilterFromBot={handleSyncFilterFromBot}
            onReservationCreatedFromBot={(reservation) => {
              loadAvailability();
              handlePayDepositModal(reservation);
            }}
            onAddDishFromBot={(dishId) => {
              handleChangeDishQty(dishId, (preOrderMap[dishId] || 0) + 1);
              showToast('Đã thêm món gợi ý từ Trợ lý AI vào danh sách đặt trước!');
            }}
          />
        </>
      )}
    </div>
  );
}
