import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  CreditCard,
  Minus,
  Plus,
  QrCode,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { api, formatDateVi, formatVnd } from '../api.js';

export function CheckInQRCode({ value, size = 132 }) {
  // Deterministic crisp SVG QR pattern derived from code string
  const seedStr = String(value || 'MN-2841');
  const cells = 15;
  const grid = [];
  for (let r = 0; r < cells; r++) {
    for (let c = 0; c < cells; c++) {
      const inFinder =
        (r < 4 && c < 4) || (r < 4 && c >= cells - 4) || (r >= cells - 4 && c < 4);
      let filled = false;
      if (inFinder) {
        const lr = r < 4 ? r : r - (cells - 4);
        const lc = c < 4 ? c : c - (cells - 4);
        filled = lr === 0 || lr === 3 || lc === 0 || lc === 3 || (lr === 1 && lc === 1) || (lr === 2 && lc === 2);
      } else {
        const hash = (seedStr.charCodeAt((r * cells + c) % seedStr.length) * (r + 3) + c * 17) % 7;
        filled = hash < 3;
      }
      if (filled) grid.push({ r, c });
    }
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${cells * 10} ${cells * 10}`}
      style={{ background: '#FFFFFF', padding: 8, borderRadius: 12, border: '1px solid #EAE6DF' }}
      aria-label={`Mã QR ${seedStr}`}
    >
      {grid.map((cell, i) => (
        <rect
          key={i}
          x={cell.c * 10}
          y={cell.r * 10}
          width="9"
          height="9"
          rx="1.5"
          fill="#18181B"
        />
      ))}
    </svg>
  );
}

export default function BookingModal({
  isOpen,
  onClose,
  date,
  timeSlot,
  guests,
  selectedTable,
  availableTables,
  onSelectTable,
  menuItems,
  preOrderMap,
  onChangeQty,
  existingPendingReservation,
  onBookingCompleted,
}) {
  const [step, setStep] = useState(1);
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [occasion, setOccasion] = useState('Bữa tối thông thường');
  const [note, setNote] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('VietQR');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [createdReservation, setCreatedReservation] = useState(null);
  const [countdown, setCountdown] = useState(15 * 60);

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (existingPendingReservation) {
      setCreatedReservation(existingPendingReservation);
      setStep(existingPendingReservation.depositPaid ? 4 : 3);
      setCountdown(15 * 60);
    } else {
      setCreatedReservation(null);
      setStep(1);
      setCountdown(15 * 60);
    }
  }, [isOpen, existingPendingReservation]);

  useEffect(() => {
    if (!isOpen || step !== 3) return undefined;
    const timer = setInterval(() => {
      setCountdown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [isOpen, step]);

  if (!isOpen) return null;

  const preOrderList = Object.entries(preOrderMap)
    .filter(([, qty]) => qty > 0)
    .map(([id, quantity]) => {
      const dish = menuItems.find((m) => m.id === id);
      return dish ? { ...dish, quantity } : null;
    })
    .filter(Boolean);

  const preOrderTotal = preOrderList.reduce((s, i) => s + i.price * i.quantity, 0);
  const tableDeposit = selectedTable ? selectedTable.depositBase : 200000;
  const preOrderDeposit = Math.round(preOrderTotal * 0.3);
  const totalDeposit = tableDeposit + preOrderDeposit;

  const quickDishes = menuItems.filter((m) => m.signature && m.available).slice(0, 4);

  async function handleCreateReservation() {
    setError('');
    if (!selectedTable) {
      setError('Vui lòng chọn một bàn trống trước khi tiếp tục.');
      setStep(1);
      return;
    }
    if (!customerName.trim() || !phone.trim()) {
      setError('Vui lòng nhập đầy đủ họ tên và số điện thoại liên hệ.');
      setStep(1);
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.createReservation({
        customerName,
        phone,
        email,
        date,
        timeSlot,
        guests,
        tableId: selectedTable.id,
        occasion,
        note,
        preOrderItems: preOrderList.map((i) => ({ menuId: i.id, quantity: i.quantity })),
        paymentMethod,
        markDepositPaid: false,
      });
      setCreatedReservation(res);
      setStep(3);
      onBookingCompleted(res, false);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleConfirmDeposit() {
    if (!createdReservation) return;
    setError('');
    setSubmitting(true);
    try {
      const paid = await api.payDeposit(createdReservation.id, paymentMethod);
      setCreatedReservation(paid);
      setStep(4);
      onBookingCompleted(paid, true);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  const mins = String(Math.floor(countdown / 60)).padStart(2, '0');
  const secs = String(countdown % 60).padStart(2, '0');

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Hoàn tất đặt bàn và đặt cọc">
      <div className="modal-card">
        <div className="modal-header">
          <div>
            <p className="caps-sm" style={{ color: 'var(--gold-ink)' }}>
              Mộc Nhiên Dining · Đặt bàn trực tuyến
            </p>
            <h3 style={{ fontSize: 22, marginTop: 2 }}>
              {step === 4 ? 'Thẻ Xác Nhận Giữ Bàn' : 'Hoàn tất đặt bàn & đặt cọc'}
            </h3>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Đóng">
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          {step < 4 && (
            <div className="step-bar">
              <div className={`step-pill ${step === 1 ? 'active' : step > 1 ? 'done' : ''}`}>
                1. Thông tin &amp; Bàn
              </div>
              <div className={`step-pill ${step === 2 ? 'active' : step > 2 ? 'done' : ''}`}>
                2. Món đặt trước ({preOrderList.reduce((s, i) => s + i.quantity, 0)})
              </div>
              <div className={`step-pill ${step === 3 ? 'active' : ''}`}>
                3. Đặt cọc giữ bàn
              </div>
            </div>
          )}

          {error && (
            <div
              style={{
                marginBottom: 18,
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
              <AlertCircle size={16} style={{ flexShrink: 0 }} />
              <span>{error}</span>
            </div>
          )}

          {/* STEP 1: Thông tin bàn & khách */}
          {step === 1 && (
            <div>
              <div
                style={{
                  padding: 16,
                  borderRadius: 16,
                  background: 'var(--white)',
                  border: '1px solid var(--hairline)',
                  marginBottom: 18,
                }}
              >
                <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 10 }}>
                  <div>
                    <p className="caps-sm" style={{ color: 'var(--stone)' }}>
                      Lịch đặt bàn đã chọn
                    </p>
                    <p className="num" style={{ marginTop: 4, fontWeight: 700, fontSize: 15 }}>
                      {formatDateVi(date)} · {timeSlot} · {guests} khách
                    </p>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <p className="caps-sm" style={{ color: 'var(--stone)' }}>
                      Bàn đã chọn
                    </p>
                    <p style={{ marginTop: 4, fontWeight: 700, color: 'var(--gold-ink)' }}>
                      {selectedTable ? `${selectedTable.code} · ${selectedTable.zoneLabel}` : 'Chưa chọn bàn'}
                    </p>
                  </div>
                </div>

                {!selectedTable && availableTables.length > 0 && (
                  <div style={{ marginTop: 14, paddingTop: 12, borderTop: '1px solid var(--hairline)' }}>
                    <p style={{ fontSize: 12.5, color: 'var(--stone)', marginBottom: 8 }}>
                      Chọn nhanh một bàn đang trống cho {guests} khách:
                    </p>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                      {availableTables.map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          className="btn-outline"
                          style={{ height: 34, padding: '0 12px', fontSize: 12 }}
                          onClick={() => onSelectTable(t)}
                        >
                          {t.code} ({t.zoneLabel}, {t.capacity} chỗ)
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div style={{ display: 'grid', gap: 14, gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
                <div>
                  <label className="caps-sm field-label">Họ và tên *</label>
                  <input
                    className="text-input"
                    placeholder="Nguyễn Minh Anh"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                  />
                </div>
                <div>
                  <label className="caps-sm field-label">Số điện thoại *</label>
                  <input
                    className="text-input num"
                    placeholder="0901 234 567"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                </div>
                <div>
                  <label className="caps-sm field-label">Email nhận xác nhận</label>
                  <input
                    type="email"
                    className="text-input"
                    placeholder="minhanh@gmail.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
                <div>
                  <label className="caps-sm field-label">Dịp dùng bữa</label>
                  <select className="text-input" value={occasion} onChange={(e) => setOccasion(e.target.value)}>
                    <option>Bữa tối thông thường</option>
                    <option>Hẹn hò lãng mạn</option>
                    <option>Kỷ niệm / Sinh nhật</option>
                    <option>Tiếp đối tác VIP</option>
                    <option>Sum họp gia đình</option>
                  </select>
                </div>
              </div>

              <div style={{ marginTop: 14 }}>
                <label className="caps-sm field-label">Ghi chú cho bếp &amp; phục vụ</label>
                <textarea
                  rows={2}
                  className="text-input"
                  placeholder="Ví dụ: Dị ứng hải sản, cần ghế trẻ em, muốn bàn có nến..."
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                />
              </div>

              <div style={{ marginTop: 22, display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" className="btn-outline" onClick={onClose}>
                  Quay lại
                </button>
                <button
                  type="button"
                  className="btn-gold btn-gold-rect"
                  onClick={() => {
                    if (!selectedTable) {
                      setError('Vui lòng chọn một bàn trống ở phía trên.');
                      return;
                    }
                    if (!customerName.trim() || !phone.trim()) {
                      setError('Vui lòng nhập họ tên và số điện thoại.');
                      return;
                    }
                    setError('');
                    setStep(2);
                  }}
                >
                  <span>Tiếp tục: Món đặt trước</span>
                  <ArrowRight size={16} />
                </button>
              </div>
            </div>
          )}

          {/* STEP 2: Món đặt trước */}
          {step === 2 && (
            <div>
              <p style={{ fontSize: 13.5, color: 'var(--stone)', marginBottom: 14 }}>
                Đặt món trước giúp bếp Mộc Nhiên chuẩn bị nguyên liệu tươi nhất và lên món ngay khi bạn đến bàn. Bạn có
                thể bỏ qua nếu muốn gọi trực tiếp tại nhà hàng.
              </p>

              {preOrderList.length > 0 ? (
                <div
                  style={{
                    background: 'var(--white)',
                    border: '1px solid var(--hairline)',
                    borderRadius: 16,
                    padding: 16,
                    marginBottom: 16,
                    display: 'grid',
                    gap: 12,
                  }}
                >
                  {preOrderList.map((item) => (
                    <div
                      key={item.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 12,
                        paddingBottom: 10,
                        borderBottom: '1px dashed var(--hairline)',
                      }}
                    >
                      <div>
                        <p style={{ fontWeight: 600, fontSize: 14 }}>{item.name}</p>
                        <p className="num" style={{ fontSize: 12, color: 'var(--stone)' }}>
                          {formatVnd(item.price)} × {item.quantity} ={' '}
                          <strong style={{ color: 'var(--ink)' }}>{formatVnd(item.price * item.quantity)}</strong>
                        </p>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div className="qty-pill">
                          <button type="button" onClick={() => onChangeQty(item.id, item.quantity - 1)}>
                            <Minus size={12} />
                          </button>
                          <span className="num" style={{ fontSize: 12.5, fontWeight: 700 }}>
                            {item.quantity}
                          </span>
                          <button type="button" onClick={() => onChangeQty(item.id, item.quantity + 1)}>
                            <Plus size={12} />
                          </button>
                        </div>
                        <button
                          type="button"
                          className="icon-btn"
                          style={{ width: 32, height: 32 }}
                          onClick={() => onChangeQty(item.id, 0)}
                          aria-label="Xóa món"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  ))}
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14 }}>
                    <span style={{ color: 'var(--stone)' }}>Tạm tính món đặt trước</span>
                    <strong className="num">{formatVnd(preOrderTotal)}</strong>
                  </div>
                </div>
              ) : (
                <div
                  style={{
                    padding: 18,
                    borderRadius: 14,
                    border: '1px dashed var(--hairline)',
                    background: 'var(--white)',
                    marginBottom: 16,
                    fontSize: 13,
                    color: 'var(--stone)',
                  }}
                >
                  Bạn chưa chọn món đặt trước. Thêm nhanh các món đặc trưng gợi ý bên dưới hoặc tiếp tục giữ bàn:
                </div>
              )}

              <p className="caps-sm" style={{ color: 'var(--gold-ink)', marginBottom: 10 }}>
                <Sparkles size={12} style={{ verticalAlign: 'middle', marginRight: 5 }} />
                Gợi ý món đặc trưng đặt trước
              </p>
              <div style={{ display: 'grid', gap: 10, gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))' }}>
                {quickDishes.map((dish) => {
                  const q = preOrderMap[dish.id] || 0;
                  return (
                    <div
                      key={dish.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 10,
                        padding: '10px 12px',
                        borderRadius: 12,
                        border: '1px solid var(--hairline)',
                        background: 'var(--white)',
                      }}
                    >
                      <div style={{ minWidth: 0 }}>
                        <p style={{ fontSize: 13, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {dish.name}
                        </p>
                        <p className="num" style={{ fontSize: 12, color: 'var(--gold-ink)', fontWeight: 600 }}>
                          {formatVnd(dish.price)}
                        </p>
                      </div>
                      <button
                        type="button"
                        className="add-dish-btn"
                        onClick={() => onChangeQty(dish.id, q + 1)}
                      >
                        <Plus size={12} /> {q > 0 ? `(${q})` : 'Thêm'}
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Deposit breakdown */}
              <div
                style={{
                  marginTop: 18,
                  padding: 16,
                  borderRadius: 14,
                  background: '#faf6ed',
                  border: '1px solid #e7d8b6',
                  display: 'grid',
                  gap: 6,
                  fontSize: 13,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Cọc giữ bàn ({selectedTable?.code} · {selectedTable?.zoneLabel})</span>
                  <strong className="num">{formatVnd(tableDeposit)}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Cọc 30% món đặt trước ({formatVnd(preOrderTotal)})</span>
                  <strong className="num">{formatVnd(preOrderDeposit)}</strong>
                </div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    paddingTop: 8,
                    marginTop: 4,
                    borderTop: '1px solid #e2cfa4',
                    fontSize: 15,
                  }}
                >
                  <strong>Tổng tiền cọc cần thanh toán</strong>
                  <strong className="num" style={{ color: 'var(--gold-ink)' }}>
                    {formatVnd(totalDeposit)}
                  </strong>
                </div>
              </div>

              <div style={{ marginTop: 20, display: 'flex', justifyContent: 'space-between', gap: 10 }}>
                <button type="button" className="btn-outline" onClick={() => setStep(1)}>
                  <ArrowLeft size={15} /> Quay lại
                </button>
                <button
                  type="button"
                  className="btn-gold btn-gold-rect"
                  disabled={submitting}
                  onClick={handleCreateReservation}
                >
                  <span>{submitting ? 'Đang kiểm tra & khóa bàn...' : 'Khóa bàn & Chuyển sang đặt cọc'}</span>
                  <ArrowRight size={16} />
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: Thanh toán cọc VietQR / VNPay / MoMo */}
          {step === 3 && createdReservation && (
            <div>
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                  padding: '12px 16px',
                  borderRadius: 14,
                  background: '#fffbeb',
                  border: '1px solid #fde68a',
                  marginBottom: 18,
                  fontSize: 13,
                  color: '#92400e',
                }}
              >
                <span>
                  Đã tạm giữ bàn <strong>{createdReservation.tableCode}</strong> (Mã{' '}
                  <strong className="num">{createdReservation.code}</strong>). Hoàn tất cọc để xác nhận chắc chắn:
                </span>
                <strong className="num">Giữ chỗ: {mins}:{secs}</strong>
              </div>

              <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
                {['VietQR', 'MoMo', 'VNPay'].map((m) => (
                  <button
                    key={m}
                    type="button"
                    className={`cat-pill ${paymentMethod === m ? 'active' : ''}`}
                    style={{ border: paymentMethod === m ? '1px solid var(--champagne)' : '1px solid var(--hairline)' }}
                    onClick={() => setPaymentMethod(m)}
                  >
                    <CreditCard size={14} /> {m}
                  </button>
                ))}
              </div>

              <div
                style={{
                  display: 'grid',
                  gap: 20,
                  gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
                  alignItems: 'center',
                  background: 'var(--white)',
                  border: '1px solid var(--hairline)',
                  borderRadius: 18,
                  padding: 20,
                }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
                  <CheckInQRCode value={`PAY-${paymentMethod}-${createdReservation.code}`} size={168} />
                  <span style={{ fontSize: 11.5, color: 'var(--stone)', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <QrCode size={13} /> Quét mã {paymentMethod} để thanh toán cọc
                  </span>
                </div>

                <div style={{ display: 'grid', gap: 10, fontSize: 13.5 }}>
                  <div>
                    <p className="caps-sm" style={{ color: 'var(--stone)' }}>Ngân hàng thụ hưởng</p>
                    <p style={{ fontWeight: 700, marginTop: 2 }}>Vietcombank · CN Sài Gòn</p>
                  </div>
                  <div>
                    <p className="caps-sm" style={{ color: 'var(--stone)' }}>Số tài khoản</p>
                    <p className="num" style={{ fontWeight: 700, marginTop: 2 }}>1028 7300 2688 — MOC NHIEN DINING</p>
                  </div>
                  <div>
                    <p className="caps-sm" style={{ color: 'var(--stone)' }}>Nội dung chuyển khoản</p>
                    <p className="num" style={{ fontWeight: 700, color: 'var(--gold-ink)', marginTop: 2 }}>
                      COC {createdReservation.code}
                    </p>
                  </div>
                  <div>
                    <p className="caps-sm" style={{ color: 'var(--stone)' }}>Số tiền đặt cọc</p>
                    <p className="num" style={{ fontSize: 22, fontWeight: 700, color: 'var(--ink)', marginTop: 2 }}>
                      {formatVnd(createdReservation.depositAmount)}
                    </p>
                  </div>
                </div>
              </div>

              <p style={{ marginTop: 12, fontSize: 12, color: 'var(--stone)', display: 'flex', gap: 6, alignItems: 'center' }}>
                <ShieldCheck size={14} style={{ color: 'var(--gold-ink)' }} />
                Tiền cọc sẽ được trừ trực tiếp vào hóa đơn bữa tối. Hoàn cọc 100% nếu hủy trước giờ hẹn 2 tiếng.
              </p>

              <div style={{ marginTop: 20, display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
                <button type="button" className="btn-outline" onClick={onClose}>
                  Thanh toán sau (Giữ tạm)
                </button>
                <button
                  type="button"
                  className="btn-gold btn-gold-rect"
                  disabled={submitting}
                  onClick={handleConfirmDeposit}
                >
                  <CheckCircle2 size={16} />
                  <span>{submitting ? 'Đang xác nhận giao dịch...' : 'Xác nhận đã thanh toán cọc'}</span>
                </button>
              </div>
            </div>
          )}

          {/* STEP 4: Vé xác nhận & QR Check-in */}
          {step === 4 && createdReservation && (
            <div>
              <div className="ticket-surface" style={{ marginTop: 0 }}>
                <span className="ticket-hole-left" aria-hidden="true" />
                <span className="ticket-hole-right" aria-hidden="true" />

                <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 20, alignItems: 'center' }}>
                  <div style={{ flex: 1, minWidth: 230 }}>
                    <span className="status-badge emerald">
                      <CheckCircle2 size={13} /> Đã xác nhận &amp; Đã đặt cọc
                    </span>
                    <h3 style={{ fontSize: 28, marginTop: 12 }} className="num">
                      {createdReservation.code}
                    </h3>
                    <p style={{ marginTop: 4, fontSize: 14, fontWeight: 600 }}>
                      {createdReservation.customerName} · {createdReservation.phone}
                    </p>

                    <div style={{ marginTop: 16, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, fontSize: 13 }}>
                      <div>
                        <p className="caps-sm" style={{ color: 'var(--stone)' }}>Thời gian</p>
                        <p className="num" style={{ fontWeight: 700, marginTop: 3 }}>
                          {createdReservation.timeSlot} · {createdReservation.date}
                        </p>
                      </div>
                      <div>
                        <p className="caps-sm" style={{ color: 'var(--stone)' }}>Vị trí bàn</p>
                        <p style={{ fontWeight: 700, marginTop: 3 }}>
                          {createdReservation.tableCode} ({createdReservation.zoneLabel}) · {createdReservation.guests} khách
                        </p>
                      </div>
                      <div>
                        <p className="caps-sm" style={{ color: 'var(--stone)' }}>Tiền cọc đã thu</p>
                        <p className="num" style={{ fontWeight: 700, color: '#047857', marginTop: 3 }}>
                          {formatVnd(createdReservation.depositAmount)} ({createdReservation.paymentMethod})
                        </p>
                      </div>
                      <div>
                        <p className="caps-sm" style={{ color: 'var(--stone)' }}>Món đặt trước</p>
                        <p className="num" style={{ fontWeight: 700, marginTop: 3 }}>
                          {createdReservation.preOrderItems?.length || 0} món ({formatVnd(createdReservation.preOrderTotal)})
                        </p>
                      </div>
                    </div>
                  </div>

                  <div style={{ textAlign: 'center' }}>
                    <CheckInQRCode value={createdReservation.code} size={136} />
                    <p className="caps-sm" style={{ marginTop: 8, color: 'var(--stone)' }}>
                      QR Check-in tại bàn
                    </p>
                  </div>
                </div>
              </div>

              <div style={{ marginTop: 20, display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" className="btn-gold btn-gold-rect" onClick={onClose}>
                  Hoàn tất
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
