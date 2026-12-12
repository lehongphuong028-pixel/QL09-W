import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  BarChart3,
  CalendarDays,
  CheckCircle2,
  ChefHat,
  Download,
  PartyPopper,
  RefreshCw,
  Search,
  Sparkles,
  UtensilsCrossed,
} from 'lucide-react';
import { api, formatDateVi, formatVnd, STATUS_META } from '../api.js';

export default function AdminDashboard({ tables, menuItems, today, onBackToCustomer, onDataChanged }) {
  const [activeTab, setActiveTab] = useState('reservations');
  const [reservations, setReservations] = useState([]);
  const [kitchen, setKitchen] = useState({ slots: [], summary: [] });
  const [events, setEvents] = useState([]);
  const [reports, setReports] = useState(null);

  const [dateFilter, setDateFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [kitchenDate, setKitchenDate] = useState(today);
  const [loading, setLoading] = useState(false);
  const [bannerError, setBannerError] = useState('');
  const [bannerSuccess, setBannerSuccess] = useState('');

  const loadAll = useCallback(async () => {
    setLoading(true);
    setBannerError('');
    try {
      const [resData, kitData, evtData, repData] = await Promise.all([
        api.getReservations({ date: dateFilter, status: statusFilter, search }),
        api.getKitchenPrep(kitchenDate),
        api.getEvents(),
        api.getReports(),
      ]);
      setReservations(resData.reservations || []);
      setKitchen(kitData);
      setEvents(evtData.events || []);
      setReports(repData);
    } catch (err) {
      setBannerError(err.message);
    } finally {
      setLoading(false);
    }
  }, [dateFilter, statusFilter, search, kitchenDate]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  async function handleUpdateReservation(id, patch, successMsg) {
    setBannerError('');
    setBannerSuccess('');
    try {
      await api.updateReservation(id, patch);
      setBannerSuccess(successMsg);
      await loadAll();
      onDataChanged();
    } catch (err) {
      setBannerError(err.message);
    }
  }

  async function handlePayDeposit(id) {
    setBannerError('');
    setBannerSuccess('');
    try {
      await api.payDeposit(id, 'VietQR');
      setBannerSuccess('Đã xác nhận thu tiền cọc và chuyển trạng thái sang Đã xác nhận.');
      await loadAll();
      onDataChanged();
    } catch (err) {
      setBannerError(err.message);
    }
  }

  async function handleUpdateEvent(id, status) {
    try {
      await api.updateEventStatus(id, status);
      setBannerSuccess('Đã cập nhật trạng thái đơn đặt tiệc.');
      await loadAll();
    } catch (err) {
      setBannerError(err.message);
    }
  }

  async function handleToggleMenu(id, currentAvailable) {
    try {
      await api.toggleMenuAvailability(id, !currentAvailable);
      onDataChanged();
      setBannerSuccess('Đã cập nhật trạng thái thực đơn.');
    } catch (err) {
      setBannerError(err.message);
    }
  }

  function exportCsv() {
    const header = ['MaDatCho', 'KhachHang', 'SDT', 'Ngay', 'Gio', 'Ban', 'SoKhach', 'TienMonDatTruoc', 'TienCoc', 'DaCoc', 'TrangThai', 'Nguon'];
    const rows = reservations.map((r) => [
      r.code,
      `"${r.customerName}"`,
      r.phone,
      r.date,
      r.timeSlot,
      r.tableCode,
      r.guests,
      r.preOrderTotal,
      r.depositAmount,
      r.depositPaid ? 'Co' : 'Chua',
      r.status,
      r.source,
    ]);
    const csv = '\uFEFF' + [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `moc-nhien-bao-cao-${today}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const tabs = [
    { id: 'reservations', label: `Quản lý đặt chỗ (${reservations.length})`, icon: CalendarDays },
    { id: 'kitchen', label: 'Chuẩn bị Bếp', icon: ChefHat },
    { id: 'reports', label: 'Báo cáo & Thống kê', icon: BarChart3 },
    { id: 'events', label: `Đặt tiệc (${events.length})`, icon: PartyPopper },
    { id: 'menu', label: 'Thực đơn', icon: UtensilsCrossed },
  ];

  return (
    <div className="admin-shell">
      <div className="container">
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 14,
            marginBottom: 24,
          }}
        >
          <div>
            <p className="caps-sm" style={{ color: 'var(--gold-ink)' }}>
              Cổng vận hành nội bộ · Mộc Nhiên Dining
            </p>
            <h1 style={{ fontSize: 'clamp(1.7rem, 3vw, 2.4rem)', marginTop: 4 }}>
              Quản lý đặt chỗ, Bếp &amp; Báo cáo
            </h1>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button type="button" className="btn-outline" onClick={loadAll} disabled={loading}>
              <RefreshCw size={14} /> Làm mới
            </button>
            <button type="button" className="btn-outline" onClick={exportCsv}>
              <Download size={14} /> Xuất CSV
            </button>
            <button type="button" className="btn-dark" onClick={onBackToCustomer}>
              <ArrowLeft size={14} /> Về trang Khách hàng
            </button>
          </div>
        </div>

        {/* Admin Tabs */}
        <div className="admin-tabs">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                className={`admin-tab ${activeTab === tab.id ? 'active' : ''}`}
                onClick={() => setActiveTab(tab.id)}
              >
                <Icon size={15} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {bannerError && (
          <div
            style={{
              marginBottom: 16,
              padding: '12px 16px',
              borderRadius: 12,
              background: '#fff1f2',
              border: '1px solid #fecdd3',
              color: '#be123c',
              fontSize: 13,
              display: 'flex',
              alignItems: 'center',
              gap: 8,
            }}
          >
            <AlertCircle size={16} /> {bannerError}
          </div>
        )}

        {bannerSuccess && (
          <div
            style={{
              marginBottom: 16,
              padding: '12px 16px',
              borderRadius: 12,
              background: '#ecfdf5',
              border: '1px solid #a7f3d0',
              color: '#047857',
              fontSize: 13,
              display: 'flex',
              alignItems: 'center',
              gap: 8,
            }}
          >
            <CheckCircle2 size={16} /> {bannerSuccess}
          </div>
        )}

        {/* TAB 1: QUẢN LÝ ĐẶT CHỖ */}
        {activeTab === 'reservations' && (
          <div>
            <div
              className="luxury-card"
              style={{
                marginBottom: 18,
                padding: 16,
                display: 'flex',
                flexWrap: 'wrap',
                gap: 12,
                alignItems: 'center',
              }}
            >
              <div className="search-pill" style={{ width: 260, flex: 'none' }}>
                <Search size={15} style={{ color: 'var(--gold-ink)' }} />
                <input
                  placeholder="Tìm mã MN-, tên, SĐT, bàn..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>

              <select
                className="text-input"
                style={{ width: 170, height: 38, fontSize: 13 }}
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
              >
                <option value="all">Tất cả các ngày</option>
                <option value={today}>Hôm nay ({today})</option>
              </select>

              <select
                className="text-input"
                style={{ width: 200, height: 38, fontSize: 13 }}
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="all">Tất cả trạng thái</option>
                <option value="pending_deposit">Chờ thanh toán cọc</option>
                <option value="confirmed">Đã xác nhận</option>
                <option value="checked_in">Khách đang dùng bữa</option>
                <option value="completed">Hoàn tất</option>
                <option value="no_show">Không đến (No-show)</option>
                <option value="cancelled">Đã hủy</option>
              </select>
            </div>

            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Mã &amp; Nguồn</th>
                    <th>Khách hàng</th>
                    <th>Lịch hẹn &amp; Bàn</th>
                    <th>Món đặt trước</th>
                    <th>Đặt cọc</th>
                    <th>Trạng thái</th>
                    <th>Thao tác quản lý</th>
                  </tr>
                </thead>
                <tbody>
                  {reservations.map((r) => {
                    const st = STATUS_META[r.status] || { label: r.status, tone: 'slate' };
                    return (
                      <tr key={r.id}>
                        <td className="num">
                          <strong style={{ fontSize: 14 }}>{r.code}</strong>
                          <div style={{ marginTop: 4 }}>
                            <span
                              className="feature-chip"
                              style={{
                                fontSize: 10.5,
                                background: r.source === 'chatbot' ? '#faf6ed' : '#f4f4f5',
                                color: r.source === 'chatbot' ? '#92671d' : '#57534e',
                              }}
                            >
                              {r.source === 'chatbot' ? '⚡ Chatbot AI' : 'Web'}
                            </span>
                          </div>
                        </td>
                        <td>
                          <strong>{r.customerName}</strong>
                          <div className="num" style={{ fontSize: 12, color: 'var(--stone)' }}>{r.phone}</div>
                          {r.note && (
                            <div style={{ fontSize: 11.5, color: 'var(--gold-ink)', marginTop: 3, maxWidth: 200 }}>
                              Ghi chú: {r.note}
                            </div>
                          )}
                        </td>
                        <td className="num">
                          <strong>{r.timeSlot}</strong> · {r.date}
                          <div style={{ marginTop: 6, display: 'flex', alignItems: 'center', gap: 6 }}>
                            <select
                              aria-label={`Đổi bàn cho ${r.code}`}
                              value={r.tableId}
                              disabled={!['pending_deposit', 'confirmed'].includes(r.status)}
                              onChange={(e) =>
                                handleUpdateReservation(
                                  r.id,
                                  { tableId: e.target.value },
                                  `Đã chuyển đơn ${r.code} sang bàn ${e.target.value} (đã kiểm tra không trùng bàn).`
                                )
                              }
                              style={{
                                height: 30,
                                borderRadius: 8,
                                border: '1px solid var(--hairline)',
                                padding: '0 8px',
                                fontSize: 12,
                                fontWeight: 600,
                              }}
                            >
                              {tables.map((t) => (
                                <option key={t.id} value={t.id}>
                                  {t.code} ({t.capacity} chỗ · {t.zoneLabel})
                                </option>
                              ))}
                            </select>
                            <span style={{ fontSize: 12, color: 'var(--stone)' }}>{r.guests} khách</span>
                          </div>
                        </td>
                        <td>
                          {r.preOrderItems?.length > 0 ? (
                            <div style={{ display: 'grid', gap: 3, fontSize: 12 }}>
                              {r.preOrderItems.map((it) => (
                                <span key={it.menuId}>
                                  • {it.name} <strong>×{it.quantity}</strong>
                                </span>
                              ))}
                              <strong className="num" style={{ color: 'var(--gold-ink)', marginTop: 2 }}>
                                Tổng: {formatVnd(r.preOrderTotal)}
                              </strong>
                            </div>
                          ) : (
                            <span style={{ color: 'var(--muted)', fontSize: 12 }}>Gọi tại bàn</span>
                          )}
                        </td>
                        <td className="num">
                          <strong>{formatVnd(r.depositAmount)}</strong>
                          <div style={{ marginTop: 4 }}>
                            <span className={`status-badge ${r.depositPaid ? 'emerald' : 'amber'}`} style={{ fontSize: 10.5 }}>
                              {r.depositPaid ? `Đã thu (${r.paymentMethod})` : 'Chưa thanh toán'}
                            </span>
                          </div>
                        </td>
                        <td>
                          <span className={`status-badge ${st.tone}`}>{st.label}</span>
                        </td>
                        <td>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, maxWidth: 220 }}>
                            {!r.depositPaid && r.status === 'pending_deposit' && (
                              <button
                                type="button"
                                className="btn-gold"
                                style={{ height: 30, padding: '0 10px', fontSize: 11.5 }}
                                onClick={() => handlePayDeposit(r.id)}
                              >
                                Xác nhận cọc
                              </button>
                            )}
                            {r.status === 'confirmed' && (
                              <button
                                type="button"
                                className="btn-dark"
                                style={{ height: 30, padding: '0 10px', fontSize: 11.5 }}
                                onClick={() =>
                                  handleUpdateReservation(r.id, { status: 'checked_in' }, `Đã Check-in đơn ${r.code}.`)
                                }
                              >
                                Check-in
                              </button>
                            )}
                            {r.status === 'checked_in' && (
                              <button
                                type="button"
                                className="btn-outline"
                                style={{ height: 30, padding: '0 10px', fontSize: 11.5 }}
                                onClick={() =>
                                  handleUpdateReservation(r.id, { status: 'completed' }, `Đơn ${r.code} đã hoàn tất.`)
                                }
                              >
                                Hoàn tất
                              </button>
                            )}
                            {['confirmed', 'pending_deposit'].includes(r.status) && (
                              <>
                                <button
                                  type="button"
                                  className="btn-outline"
                                  style={{ height: 30, padding: '0 10px', fontSize: 11.5, color: '#be123c' }}
                                  onClick={() =>
                                    handleUpdateReservation(
                                      r.id,
                                      { status: 'no_show' },
                                      `Đã đánh dấu ${r.code} là Không đến (No-show) — áp dụng giữ cọc.`
                                    )
                                  }
                                >
                                  No-show
                                </button>
                                <button
                                  type="button"
                                  className="btn-outline"
                                  style={{ height: 30, padding: '0 10px', fontSize: 11.5 }}
                                  onClick={() =>
                                    handleUpdateReservation(r.id, { status: 'cancelled' }, `Đã hủy đơn ${r.code}.`)
                                  }
                                >
                                  Hủy
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 2: CHUẨN BỊ BẾP */}
        {activeTab === 'kitchen' && (
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 18 }}>
              <p style={{ fontSize: 14, color: 'var(--stone)' }}>
                Tổng hợp tự động toàn bộ <strong>món đặt trước</strong> theo khung giờ để bếp sơ chế và ra món đúng lúc khách tới bàn.
              </p>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className={`cat-pill ${kitchenDate === today ? 'active' : ''}`}
                  style={{ border: '1px solid var(--hairline)' }}
                  onClick={() => setKitchenDate(today)}
                >
                  Hôm nay ({today})
                </button>
                <button
                  type="button"
                  className={`cat-pill ${kitchenDate === 'all' ? 'active' : ''}`}
                  style={{ border: '1px solid var(--hairline)' }}
                  onClick={() => setKitchenDate('all')}
                >
                  Tất cả đơn sắp tới
                </button>
              </div>
            </div>

            <div style={{ display: 'grid', gap: 22, gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', alignItems: 'start' }}>
              {/* By Slot Cards */}
              <div style={{ display: 'grid', gap: 16 }}>
                <h3 style={{ fontSize: 20 }}>Lịch lên món theo khung giờ</h3>
                {kitchen.slots.length === 0 ? (
                  <div className="luxury-card" style={{ color: 'var(--stone)' }}>
                    Chưa có món đặt trước nào trong ngày đã chọn.
                  </div>
                ) : (
                  kitchen.slots.map((slot) => (
                    <div key={slot.timeSlot} className="luxury-card">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: 12, borderBottom: '1px solid var(--hairline)' }}>
                        <span className="font-display num" style={{ fontSize: 24, color: 'var(--gold-ink)' }}>
                          Khung {slot.timeSlot}
                        </span>
                        <span className="status-badge amber num">
                          {slot.reservationsCount} bàn · {slot.totalDishes} phần món
                        </span>
                      </div>

                      <div style={{ marginTop: 14, display: 'grid', gap: 8 }}>
                        {slot.items.map((item) => (
                          <div key={item.menuId} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13.5 }}>
                            <span>
                              <strong>{item.name}</strong>{' '}
                              <span style={{ fontSize: 11.5, color: 'var(--stone)' }}>
                                (Bàn: {item.tables.join(', ')})
                              </span>
                            </span>
                            <strong className="num" style={{ color: 'var(--ink)' }}>×{item.quantity}</strong>
                          </div>
                        ))}
                      </div>

                      <div style={{ marginTop: 14, paddingTop: 12, borderTop: '1px dashed var(--hairline)', display: 'grid', gap: 6 }}>
                        {slot.orders.map((ord) => (
                          <div key={ord.code} style={{ fontSize: 12, color: 'var(--stone)' }}>
                            <strong style={{ color: 'var(--ink)' }}>{ord.tableCode}</strong> ({ord.code} · {ord.customerName}):{' '}
                            {ord.note ? `Lưu ý: ${ord.note}` : 'Tiêu chuẩn bếp'}
                          </div>
                        ))}
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Overall Prep Summary */}
              <div className="luxury-card">
                <h3 style={{ fontSize: 20, marginBottom: 14 }}>Tổng hợp định lượng nguyên liệu</h3>
                {kitchen.summary.length === 0 ? (
                  <p style={{ color: 'var(--stone)', fontSize: 13 }}>Không có dữ liệu.</p>
                ) : (
                  <div style={{ display: 'grid', gap: 12 }}>
                    {kitchen.summary.map((s) => (
                      <div
                        key={s.menuId}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          paddingBottom: 10,
                          borderBottom: '1px solid var(--hairline)',
                          fontSize: 13.5,
                        }}
                      >
                        <span>{s.name}</span>
                        <span className="status-badge slate num">{s.quantity} phần</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: BÁO CÁO & THỐNG KÊ */}
        {activeTab === 'reports' && reports && (
          <div style={{ display: 'grid', gap: 22 }}>
            <div className="kpi-grid">
              <div className="kpi-card">
                <p className="caps-sm" style={{ color: 'var(--stone)' }}>Tổng lượt đặt bàn</p>
                <p className="font-display num" style={{ fontSize: 34, marginTop: 8 }}>{reports.kpis.totalReservations}</p>
                <p style={{ fontSize: 12, color: 'var(--gold-ink)', marginTop: 6 }}>
                  <Sparkles size={12} style={{ verticalAlign: 'middle' }} /> {reports.kpis.chatbotCount} đơn qua Chatbot AI
                </p>
              </div>

              <div className="kpi-card">
                <p className="caps-sm" style={{ color: 'var(--stone)' }}>Tiền cọc đã thu</p>
                <p className="font-display num" style={{ fontSize: 28, marginTop: 10, color: '#047857' }}>
                  {formatVnd(reports.kpis.totalDepositCollected)}
                </p>
                <p style={{ fontSize: 12, color: 'var(--stone)', marginTop: 6 }}>
                  {reports.kpis.pendingCount} đơn đang chờ thanh toán cọc
                </p>
              </div>

              <div className="kpi-card">
                <p className="caps-sm" style={{ color: 'var(--stone)' }}>Doanh thu món đặt trước</p>
                <p className="font-display num" style={{ fontSize: 28, marginTop: 10 }}>
                  {formatVnd(reports.kpis.totalPreOrderRevenue)}
                </p>
                <p style={{ fontSize: 12, color: 'var(--stone)', marginTop: 6 }}>
                  Tổng {reports.kpis.totalGuests} lượt thực khách
                </p>
              </div>

              <div className="kpi-card">
                <p className="caps-sm" style={{ color: 'var(--stone)' }}>Hiệu quả chống No-show</p>
                <p className="font-display num" style={{ fontSize: 34, marginTop: 8, color: '#047857' }}>
                  {reports.kpis.showUpRate}%
                </p>
                <p style={{ fontSize: 12, color: 'var(--stone)', marginTop: 6 }}>
                  Tỷ lệ đến bàn · No-show chỉ {reports.kpis.noShowRate}% ({reports.kpis.noShowCount} đơn)
                </p>
              </div>
            </div>

            <div style={{ display: 'grid', gap: 22, gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))' }}>
              {/* Daily chart */}
              <div className="luxury-card">
                <h3 style={{ fontSize: 20 }}>Xu hướng đặt bàn &amp; doanh thu 7 ngày</h3>
                <div style={{ marginTop: 22, display: 'grid', gridTemplateColumns: `repeat(${reports.daily.length}, 1fr)`, gap: 10, alignItems: 'end', height: 180 }}>
                  {reports.daily.map((d) => {
                    const maxRev = Math.max(...reports.daily.map((x) => x.revenue), 1);
                    const hPct = Math.max(10, Math.round((d.revenue / maxRev) * 100));
                    return (
                      <div key={d.date} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', height: '100%', justifyContent: 'flex-end', gap: 6 }}>
                        <span className="num" style={{ fontSize: 11, fontWeight: 700, color: 'var(--gold-ink)' }}>
                          {d.bookings}
                        </span>
                        <div
                          title={`${d.label}: ${d.bookings} bàn · ${formatVnd(d.revenue)}`}
                          style={{
                            width: '100%',
                            maxWidth: 36,
                            height: `${hPct}%`,
                            borderRadius: '8px 8px 3px 3px',
                            background: 'linear-gradient(180deg, #CFA556 0%, #B08334 100%)',
                          }}
                        />
                        <span className="num" style={{ fontSize: 11, color: 'var(--stone)' }}>{d.label}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Zone + TimeSlot breakdown */}
              <div className="luxury-card">
                <h3 style={{ fontSize: 20 }}>Phân bổ theo khu vực &amp; khung giờ</h3>
                <div style={{ marginTop: 18, display: 'grid', gap: 12 }}>
                  {reports.byZone.map((z) => {
                    const maxZ = Math.max(...reports.byZone.map((x) => x.count), 1);
                    return (
                      <div key={z.zone}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 5 }}>
                          <strong>{z.zone}</strong>
                          <span className="num" style={{ color: 'var(--stone)' }}>
                            {z.count} lượt · {formatVnd(z.revenue)}
                          </span>
                        </div>
                        <div className="bar-track">
                          <div className="bar-fill" style={{ width: `${(z.count / maxZ) * 100}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div style={{ marginTop: 22, paddingTop: 16, borderTop: '1px solid var(--hairline)' }}>
                  <p className="caps-sm" style={{ color: 'var(--stone)', marginBottom: 10 }}>Khung giờ cao điểm</p>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    {reports.byTimeSlot.map((s) => (
                      <span key={s.timeSlot} className="feature-chip num" style={{ fontWeight: 600 }}>
                        {s.timeSlot}: <strong style={{ color: 'var(--gold-ink)' }}>{s.count} bàn</strong>
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Top Pre-ordered Dishes */}
            <div className="luxury-card">
              <h3 style={{ fontSize: 20, marginBottom: 16 }}>Top món đặt trước được yêu thích nhất</h3>
              <div style={{ display: 'grid', gap: 12 }}>
                {reports.topDishes.map((dish, idx) => (
                  <div
                    key={dish.menuId}
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      justifyContent: 'space-between',
                      gap: 10,
                      paddingBottom: 10,
                      borderBottom: '1px solid var(--hairline)',
                      fontSize: 13.5,
                    }}
                  >
                    <span>
                      <strong className="num" style={{ color: 'var(--gold-ink)', marginRight: 10 }}>
                        0{idx + 1}
                      </strong>
                      <strong>{dish.name}</strong>
                    </span>
                    <span className="num" style={{ color: 'var(--stone)' }}>
                      <strong style={{ color: 'var(--ink)' }}>{dish.quantity} phần</strong> · {formatVnd(dish.revenue)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: ĐẶT TIỆC / SỰ KIỆN */}
        {activeTab === 'events' && (
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Mã tiệc</th>
                  <th>Khách hàng / Đơn vị</th>
                  <th>Gói tiệc &amp; Thời gian</th>
                  <th>Dự toán &amp; Cọc</th>
                  <th>Yêu cầu trang trí</th>
                  <th>Trạng thái</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {events.map((ev) => (
                  <tr key={ev.id}>
                    <td className="num"><strong>{ev.code}</strong></td>
                    <td>
                      <strong>{ev.customerName}</strong>
                      <div className="num" style={{ fontSize: 12, color: 'var(--stone)' }}>{ev.phone}</div>
                    </td>
                    <td className="num">
                      <strong>{ev.eventType}</strong>
                      <div style={{ fontSize: 12, color: 'var(--stone)' }}>
                        {formatDateVi(ev.date)} · {ev.timeSlot} · {ev.guests} khách
                      </div>
                      <div style={{ fontSize: 11.5, color: 'var(--gold-ink)' }}>{ev.zonePreference}</div>
                    </td>
                    <td className="num">
                      <strong>{formatVnd(ev.estimatedTotal)}</strong>
                      <div style={{ fontSize: 12, color: 'var(--stone)' }}>Cọc: {formatVnd(ev.depositRequired)}</div>
                    </td>
                    <td style={{ maxWidth: 240, fontSize: 12.5, color: 'var(--stone)' }}>
                      {ev.decorationNote || 'Tiêu chuẩn gói tiệc'}
                    </td>
                    <td>
                      <span className={`status-badge ${ev.status === 'confirmed' ? 'emerald' : ev.status === 'cancelled' ? 'muted' : 'amber'}`}>
                        {ev.status === 'confirmed' ? 'Đã chốt tiệc' : ev.status === 'cancelled' ? 'Đã hủy' : 'Chờ tư vấn'}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        {ev.status !== 'confirmed' && (
                          <button
                            type="button"
                            className="btn-gold"
                            style={{ height: 30, padding: '0 10px', fontSize: 11.5 }}
                            onClick={() => handleUpdateEvent(ev.id, 'confirmed')}
                          >
                            Chốt tiệc
                          </button>
                        )}
                        {ev.status !== 'cancelled' && (
                          <button
                            type="button"
                            className="btn-outline"
                            style={{ height: 30, padding: '0 10px', fontSize: 11.5 }}
                            onClick={() => handleUpdateEvent(ev.id, 'cancelled')}
                          >
                            Hủy
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* TAB 5: QUẢN LÝ THỰC ĐƠN */}
        {activeTab === 'menu' && (
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Món ăn</th>
                  <th>Đơn giá</th>
                  <th>Thời gian chuẩn bị</th>
                  <th>Trạng thái phục vụ</th>
                  <th>Bật / Tắt</th>
                </tr>
              </thead>
              <tbody>
                {menuItems.map((m) => (
                  <tr key={m.id}>
                    <td>
                      <strong>{m.name}</strong>
                      <div style={{ fontSize: 12, color: 'var(--stone)' }}>{m.description}</div>
                    </td>
                    <td className="num"><strong>{formatVnd(m.price)}</strong></td>
                    <td className="num">{m.prepMinutes} phút</td>
                    <td>
                      <span className={`status-badge ${m.available ? 'emerald' : 'rose'}`}>
                        {m.available ? 'Đang phục vụ' : 'Tạm hết món'}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn-outline"
                        style={{ height: 32, padding: '0 12px', fontSize: 12 }}
                        onClick={() => handleToggleMenu(m.id, m.available)}
                      >
                        {m.available ? 'Báo hết món' : 'Mở bán lại'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
