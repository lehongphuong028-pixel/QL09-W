import React, { useState } from 'react';
import {
  AlertCircle,
  CalendarClock,
  CheckCircle2,
  CreditCard,
  Phone,
  Search,
  Sparkles,
  Ticket,
  XCircle,
} from 'lucide-react';
import { api, formatDateVi, formatVnd, STATUS_META } from '../api.js';
import { CheckInQRCode } from './BookingModal.jsx';

export default function LookupSection({ timeSlots, onPayDepositForReservation, onReservationMutated }) {
  const [code, setCode] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [rescheduleSlot, setRescheduleSlot] = useState('');
  const [feedback, setFeedback] = useState('');

  async function runLookup(targetCode, targetPhone) {
    setError('');
    setFeedback('');
    setLoading(true);
    try {
      const data = await api.lookupReservation({ code: targetCode, phone: targetPhone });
      setResult(data);
      setRescheduleSlot(data.timeSlot);
    } catch (err) {
      setResult(null);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    runLookup(code, phone);
  }

  function handleQuickDemo() {
    setCode('MN-2841');
    setPhone('0901234567');
    runLookup('MN-2841', '0901234567');
  }

  async function handleReschedule() {
    if (!result || !rescheduleSlot || rescheduleSlot === result.timeSlot) return;
    setError('');
    setFeedback('');
    try {
      const updated = await api.updateReservation(result.id, { timeSlot: rescheduleSlot });
      setResult(updated);
      setFeedback(`Đã đổi khung giờ sang ${updated.timeSlot} thành công.`);
      onReservationMutated();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleCancel() {
    if (!result) return;
    setError('');
    setFeedback('');
    try {
      const updated = await api.updateReservation(result.id, { status: 'cancelled' });
      setResult(updated);
      setFeedback('Đã hủy đặt chỗ và mở lại bàn trên sơ đồ. Chính sách hoàn cọc trước 2 tiếng được áp dụng.');
      onReservationMutated();
    } catch (err) {
      setError(err.message);
    }
  }

  const statusMeta = result ? STATUS_META[result.status] || { label: result.status, tone: 'slate' } : null;
  const elapsedMinutes = result?.createdAt
    ? (Date.now() - new Date(result.createdAt).getTime()) / 60000
    : 999;
  const freeQuickEditMins = Math.max(0, Math.ceil(15 - elapsedMinutes));

  return (
    <section id="tra-cuu" className="section-block bg-warm">
      <div className="container-narrow">
        <header>
          <div className="section-eyebrow">
            <span className="caps num" style={{ color: 'var(--gold-ink)' }}>
              03
            </span>
            <span className="eyebrow-line" aria-hidden="true" />
            <span className="caps" style={{ color: 'var(--stone)' }}>
              Tra cứu đặt chỗ
            </span>
            <span className="eyebrow-note">Hiển thị Thẻ Xác Nhận Giữ Bàn &amp; QR Check-in</span>
          </div>
          <h2 className="section-title">
            Tìm lại <em>đặt chỗ của bạn</em>
          </h2>
        </header>

        <div className="lookup-box">
          <form className="lookup-form" onSubmit={handleSubmit}>
            <div>
              <label htmlFor="lookup-code" className="caps-sm field-label">
                Mã đặt chỗ
              </label>
              <div className="input-wrap">
                <Ticket size={16} className="input-icon" />
                <input
                  id="lookup-code"
                  required
                  placeholder="MN-2841"
                  className="text-input with-icon num"
                  style={{ textTransform: 'uppercase', letterSpacing: '0.06em' }}
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                />
              </div>
            </div>

            <div>
              <label htmlFor="lookup-phone" className="caps-sm field-label">
                Số điện thoại
              </label>
              <div className="input-wrap">
                <Phone size={16} className="input-icon" />
                <input
                  id="lookup-phone"
                  inputMode="tel"
                  placeholder="0901 234 567"
                  className="text-input with-icon num"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>
            </div>

            <button type="submit" className="btn-gold btn-gold-rect" disabled={loading}>
              <Search size={16} />
              <span>{loading ? 'Đang tìm...' : 'Tra cứu'}</span>
            </button>
          </form>

          <div style={{ marginTop: 14 }}>
            <button
              type="button"
              onClick={handleQuickDemo}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '6px 14px',
                borderRadius: 999,
                border: '1px solid #eae4d7',
                background: '#faf8f5',
                fontSize: 12,
                color: 'var(--stone)',
              }}
            >
              <Sparkles size={13} style={{ color: 'var(--gold-ink)' }} />
              Thử tra cứu nhanh với mã mẫu <strong className="num" style={{ color: 'var(--ink)' }}>MN-2841</strong>
            </button>
          </div>

          {error && (
            <div
              style={{
                marginTop: 16,
                padding: '12px 14px',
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
              <AlertCircle size={16} />
              <span>{error}</span>
            </div>
          )}

          {feedback && (
            <div
              style={{
                marginTop: 16,
                padding: '12px 14px',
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
              <CheckCircle2 size={16} />
              <span>{feedback}</span>
            </div>
          )}

          <div className="ticket-surface">
            <span className="ticket-hole-left" aria-hidden="true" />
            <span className="ticket-hole-right" aria-hidden="true" />

            {!result ? (
              <div style={{ textAlign: 'center', padding: '18px 10px' }}>
                <span
                  style={{
                    display: 'inline-grid',
                    placeItems: 'center',
                    width: 48,
                    height: 48,
                    borderRadius: '50%',
                    background: '#fff',
                    border: '1px solid #eae4d7',
                    color: 'var(--gold-ink)',
                  }}
                >
                  <Ticket size={20} />
                </span>
                <p style={{ marginTop: 14, maxWidth: 420, marginInline: 'auto', fontSize: 13.5, color: 'var(--stone)' }}>
                  Nhập mã đặt chỗ và số điện thoại để hiển thị Thẻ Xác Nhận Giữ Bàn, trạng thái đặt cọc, món đặt trước
                  cùng mã QR Check-in tại nhà hàng.
                </p>
              </div>
            ) : (
              <div>
                <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 24, alignItems: 'center' }}>
                  <div style={{ flex: 1, minWidth: 250 }}>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                      <span className={`status-badge ${statusMeta.tone}`}>{statusMeta.label}</span>
                      <span className={`status-badge ${result.depositPaid ? 'emerald' : 'amber'}`}>
                        {result.depositPaid ? `Đã cọc ${formatVnd(result.depositAmount)}` : `Chờ cọc ${formatVnd(result.depositAmount)}`}
                      </span>
                      {['pending_deposit', 'confirmed'].includes(result.status) && (
                        <span className={`status-badge ${freeQuickEditMins > 0 ? 'blue' : 'slate'}`}>
                          {freeQuickEditMins > 0
                            ? `Còn ${freeQuickEditMins}p đổi/hủy nhanh`
                            : 'Đổi/hủy hoàn cọc trước 2h'}
                        </span>
                      )}
                    </div>

                    <h3 className="num" style={{ fontSize: 28, marginTop: 10 }}>
                      {result.code} · {result.customerName}
                    </h3>
                    <p className="num" style={{ fontSize: 13, color: 'var(--stone)', marginTop: 3 }}>
                      SĐT: {result.phone} {result.occasion ? `· Dịp: ${result.occasion}` : ''}
                    </p>

                    <div
                      style={{
                        marginTop: 16,
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                        gap: 12,
                        fontSize: 13,
                      }}
                    >
                      <div>
                        <p className="caps-sm" style={{ color: 'var(--stone)' }}>Ngày dùng bữa</p>
                        <p className="num" style={{ fontWeight: 700, marginTop: 2 }}>{formatDateVi(result.date)}</p>
                      </div>
                      <div>
                        <p className="caps-sm" style={{ color: 'var(--stone)' }}>Khung giờ</p>
                        <p className="num" style={{ fontWeight: 700, marginTop: 2 }}>{result.timeSlot}</p>
                      </div>
                      <div>
                        <p className="caps-sm" style={{ color: 'var(--stone)' }}>Bàn &amp; Số khách</p>
                        <p style={{ fontWeight: 700, marginTop: 2 }}>
                          {result.tableCode} ({result.zoneLabel}) · {result.guests} khách
                        </p>
                      </div>
                    </div>

                    {result.preOrderItems?.length > 0 && (
                      <div
                        style={{
                          marginTop: 16,
                          paddingTop: 14,
                          borderTop: '1px dashed #dfd6c3',
                          fontSize: 12.5,
                        }}
                      >
                        <p className="caps-sm" style={{ color: 'var(--gold-ink)', marginBottom: 6 }}>
                          Món đặt trước ({formatVnd(result.preOrderTotal)})
                        </p>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                          {result.preOrderItems.map((it) => (
                            <span key={it.menuId} className="feature-chip" style={{ background: '#fff' }}>
                              {it.name} ×{it.quantity}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  <div style={{ textAlign: 'center' }}>
                    <CheckInQRCode value={result.code} size={132} />
                    <p className="caps-sm" style={{ marginTop: 8, color: 'var(--stone)' }}>
                      QR Check-in
                    </p>
                  </div>
                </div>

                {/* Self-service actions */}
                {['pending_deposit', 'confirmed'].includes(result.status) && (
                  <div
                    style={{
                      marginTop: 20,
                      paddingTop: 16,
                      borderTop: '1px solid #e7decb',
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 12,
                    }}
                  >
                    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
                      <CalendarClock size={16} style={{ color: 'var(--gold-ink)' }} />
                      <span style={{ fontSize: 12.5, color: 'var(--stone)' }}>Đổi khung giờ:</span>
                      <select
                        className="text-input num"
                        style={{ width: 110, height: 36, fontSize: 13 }}
                        value={rescheduleSlot}
                        onChange={(e) => setRescheduleSlot(e.target.value)}
                      >
                        {timeSlots.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.label}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        className="btn-outline"
                        style={{ height: 36, fontSize: 12.5 }}
                        onClick={handleReschedule}
                        disabled={rescheduleSlot === result.timeSlot}
                      >
                        Lưu giờ mới
                      </button>
                    </div>

                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                      {!result.depositPaid && (
                        <button
                          type="button"
                          className="btn-gold"
                          style={{ height: 38, padding: '0 16px' }}
                          onClick={() => onPayDepositForReservation(result)}
                        >
                          <CreditCard size={14} /> Thanh toán cọc ngay
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn-outline"
                        style={{ height: 38, color: '#be123c', borderColor: '#fecdd3' }}
                        onClick={handleCancel}
                      >
                        <XCircle size={14} /> Hủy đặt bàn
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
