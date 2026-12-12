import React, { useState } from 'react';
import { Calendar, Check, CheckCircle2, PartyPopper, Users } from 'lucide-react';
import { api, formatVnd } from '../api.js';

export default function EventsSection({ packages, defaultDate }) {
  const [selectedPkgId, setSelectedPkgId] = useState(packages[0]?.id || 'pkg-intimate');
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [date, setDate] = useState(defaultDate || '');
  const [timeSlot, setTimeSlot] = useState('18:30');
  const [guests, setGuests] = useState(14);
  const [decorationNote, setDecorationNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [createdEvent, setCreatedEvent] = useState(null);

  const selectedPkg = packages.find((p) => p.id === selectedPkgId) || packages[0];
  const estimatedTotal = selectedPkg ? selectedPkg.pricePerGuest * guests : 0;
  const depositRequired = selectedPkg ? Math.round((estimatedTotal * selectedPkg.depositPercent) / 100) : 0;

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await api.createEvent({
        customerName,
        phone,
        email,
        packageId: selectedPkg.id,
        eventType: selectedPkg.name,
        date: date || defaultDate,
        timeSlot,
        guests,
        zonePreference: selectedPkg.zoneSuggestion,
        decorationNote,
      });
      setCreatedEvent(res);
      setCustomerName('');
      setPhone('');
      setEmail('');
      setDecorationNote('');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section id="dat-tiec" className="section-block bg-cream">
      <div className="container">
        <header>
          <div className="section-eyebrow">
            <span className="caps num" style={{ color: 'var(--gold-ink)' }}>
              04
            </span>
            <span className="eyebrow-line" aria-hidden="true" />
            <span className="caps" style={{ color: 'var(--stone)' }}>
              Đặt tiệc &amp; Sự kiện riêng
            </span>
            <span className="eyebrow-note">Từ 8 đến 56 khách · Thực đơn thiết kế riêng cùng Bếp trưởng</span>
          </div>
          <h2 className="section-title">
            Không gian riêng cho <em>dịp trọng đại</em>
          </h2>
          <p className="section-lead">
            Từ tiệc kỷ niệm ấm cúng trong Phòng VIP đến sự kiện doanh nghiệp hay bao trọn toàn bộ Sân vườn và Sảnh
            chính Mộc Nhiên Dining.
          </p>
        </header>

        {/* 3 Packages */}
        <div className="cards-3">
          {packages.map((pkg) => {
            const isSelected = pkg.id === selectedPkg?.id;
            return (
              <div
                key={pkg.id}
                className={`luxury-card ${isSelected ? 'selected' : ''}`}
                style={{ display: 'flex', flexDirection: 'column', cursor: 'pointer' }}
                onClick={() => setSelectedPkgId(pkg.id)}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="caps-sm" style={{ color: 'var(--gold-ink)' }}>
                    {pkg.guestsRange}
                  </span>
                  {isSelected && <span className="status-badge amber">Đang chọn</span>}
                </div>

                <h3 style={{ fontSize: 22, marginTop: 10 }}>{pkg.name}</h3>
                <p className="num" style={{ marginTop: 8, fontSize: 18, fontWeight: 700, color: 'var(--ink)' }}>
                  {formatVnd(pkg.pricePerGuest)}{' '}
                  <span style={{ fontSize: 12.5, fontWeight: 400, color: 'var(--stone)' }}>/ khách</span>
                </p>

                <p style={{ marginTop: 10, fontSize: 13.5, lineHeight: 1.65, color: 'var(--stone)' }}>
                  {pkg.description}
                </p>

                <ul style={{ listStyle: 'none', padding: 0, margin: '16px 0 0', display: 'grid', gap: 8, flex: 1 }}>
                  {pkg.highlights.map((h) => (
                    <li key={h} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, color: 'var(--ink)' }}>
                      <Check size={14} style={{ color: 'var(--gold-ink)', flexShrink: 0 }} />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>

                <p style={{ marginTop: 16, paddingTop: 12, borderTop: '1px solid var(--hairline)', fontSize: 12, color: 'var(--stone)' }}>
                  Không gian: <strong style={{ color: 'var(--ink)' }}>{pkg.zoneSuggestion}</strong>
                </p>
              </div>
            );
          })}
        </div>

        {/* Event Booking Form */}
        <div
          className="luxury-card"
          style={{
            marginTop: 28,
            padding: 28,
            display: 'grid',
            gap: 28,
            gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
            alignItems: 'start',
          }}
        >
          <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <PartyPopper size={18} style={{ color: 'var(--gold-ink)' }} />
              <h3 style={{ fontSize: 22 }}>Gửi yêu cầu giữ không gian tiệc</h3>
            </div>

            {error && (
              <div style={{ padding: '10px 12px', borderRadius: 10, background: '#fff1f2', color: '#be123c', fontSize: 13 }}>
                {error}
              </div>
            )}

            {createdEvent && (
              <div
                style={{
                  padding: 14,
                  borderRadius: 12,
                  background: '#ecfdf5',
                  border: '1px solid #a7f3d0',
                  color: '#047857',
                  fontSize: 13,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700 }}>
                  <CheckCircle2 size={16} /> Đã ghi nhận yêu cầu tiệc mã {createdEvent.code}!
                </div>
                <p style={{ marginTop: 4 }}>
                  Quản lý sự kiện của Mộc Nhiên Dining sẽ liên hệ xác nhận chi tiết thực đơn và đặt cọc{' '}
                  {formatVnd(createdEvent.depositRequired)} trong vòng 30 phút.
                </p>
              </div>
            )}

            <div style={{ display: 'grid', gap: 12, gridTemplateColumns: '1fr 1fr' }}>
              <div>
                <label className="caps-sm field-label">Họ tên / Công ty *</label>
                <input
                  required
                  className="text-input"
                  placeholder="Chị Bảo Ngọc / Công ty ABC"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                />
              </div>
              <div>
                <label className="caps-sm field-label">Số điện thoại *</label>
                <input
                  required
                  className="text-input num"
                  placeholder="0909 888 777"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>
            </div>

            <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))' }}>
              <div>
                <label className="caps-sm field-label">Ngày tổ chức *</label>
                <input
                  type="date"
                  required
                  className="text-input num"
                  value={date || defaultDate}
                  onChange={(e) => setDate(e.target.value)}
                />
              </div>
              <div>
                <label className="caps-sm field-label">Khung giờ</label>
                <select className="text-input num" value={timeSlot} onChange={(e) => setTimeSlot(e.target.value)}>
                  <option value="11:30">11:30 (Tiệc trưa)</option>
                  <option value="18:30">18:30 (Tiệc tối)</option>
                  <option value="19:30">19:30 (Tiệc tối)</option>
                </select>
              </div>
              <div>
                <label className="caps-sm field-label">Số lượng khách (8–56)</label>
                <input
                  type="number"
                  min={8}
                  max={56}
                  className="text-input num"
                  value={guests}
                  onChange={(e) => setGuests(Math.max(8, Math.min(56, Number(e.target.value) || 8)))}
                />
              </div>
            </div>

            <div>
              <label className="caps-sm field-label">Yêu cầu trang trí, thực đơn &amp; âm thanh</label>
              <textarea
                rows={2}
                className="text-input"
                placeholder="Hoa tươi bàn tiệc, xuất hóa đơn VAT, thực đơn không hải sản..."
                value={decorationNote}
                onChange={(e) => setDecorationNote(e.target.value)}
              />
            </div>

            <button type="submit" className="btn-gold btn-gold-rect" disabled={submitting}>
              {submitting ? 'Đang gửi yêu cầu...' : `Đặt gói ${selectedPkg?.name}`}
            </button>
          </form>

          {/* Live Cost Estimate Card */}
          <div
            style={{
              borderRadius: 18,
              padding: 22,
              background: 'linear-gradient(135deg, #1c1917 0%, #2d251e 100%)',
              color: 'var(--cream)',
            }}
          >
            <p className="caps-sm" style={{ color: '#D9B877' }}>
              Dự toán ngân sách sự kiện
            </p>
            <h3 style={{ fontSize: 24, marginTop: 8, color: '#FAF9F6' }}>{selectedPkg?.name}</h3>
            <p style={{ marginTop: 6, fontSize: 13, color: 'rgba(250,249,246,0.72)' }}>
              {selectedPkg?.zoneSuggestion}
            </p>

            <div
              style={{
                marginTop: 20,
                paddingTop: 16,
                borderTop: '1px solid rgba(255,255,255,0.14)',
                display: 'grid',
                gap: 10,
                fontSize: 13.5,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'rgba(250,249,246,0.7)' }}>
                  <Users size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} />
                  Quy mô dự kiến
                </span>
                <strong className="num">{guests} khách</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'rgba(250,249,246,0.7)' }}>
                  <Calendar size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} />
                  Đơn giá tham khảo
                </span>
                <strong className="num">{formatVnd(selectedPkg?.pricePerGuest)} / khách</strong>
              </div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  paddingTop: 12,
                  borderTop: '1px solid rgba(255,255,255,0.14)',
                  fontSize: 16,
                }}
              >
                <span>Tổng chi phí ước tính</span>
                <strong className="num" style={{ color: '#E6C786' }}>
                  {formatVnd(estimatedTotal)}
                </strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                <span style={{ color: 'rgba(250,249,246,0.7)' }}>
                  Đặt cọc giữ không gian ({selectedPkg?.depositPercent}%)
                </span>
                <strong className="num">{formatVnd(depositRequired)}</strong>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
