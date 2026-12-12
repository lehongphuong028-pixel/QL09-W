import React from 'react';
import { Clock, MapPin, Phone } from 'lucide-react';
import BrandLogo from './BrandLogo.jsx';

export default function AboutFooter({ onOpenAdmin }) {
  return (
    <>
      <section id="ve-nha-hang" className="section-block bg-cream">
        <div className="container">
          <div className="about-grid">
            <figure style={{ margin: 0 }}>
              <div
                style={{
                  borderRadius: 20,
                  overflow: 'hidden',
                  border: '1px solid var(--hairline)',
                  background: 'linear-gradient(135deg, #F5EFE4 0%, #E7D9BE 55%, #D3BC93 100%)',
                }}
              >
                <img
                  src="https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=1000&q=85"
                  alt="Bếp mở của Mộc Nhiên Dining với quầy gỗ sồi và đèn treo đồng"
                  style={{ width: '100%', aspectRatio: '4 / 5', objectFit: 'cover', display: 'block' }}
                />
              </div>
              <figcaption
                style={{
                  marginTop: 14,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  fontSize: 12.5,
                  color: 'var(--stone)',
                }}
              >
                <Clock size={15} style={{ color: 'var(--champagne)' }} />
                Bếp chuẩn bị từ 15:00 — mỗi tối nhà hàng chỉ nhận 14 bàn để giữ trọn chất lượng.
              </figcaption>
            </figure>

            <div>
              <header>
                <div className="section-eyebrow">
                  <span className="caps num" style={{ color: 'var(--gold-ink)' }}>
                    06
                  </span>
                  <span className="eyebrow-line" aria-hidden="true" />
                  <span className="caps" style={{ color: 'var(--stone)' }}>
                    Về Mộc Nhiên Dining
                  </span>
                </div>
                <h2 className="section-title">
                  Bếp mở, nguyên liệu <em>theo mùa</em>
                </h2>
              </header>

              <div
                style={{
                  marginTop: 24,
                  display: 'grid',
                  gap: 20,
                  gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                  fontSize: 14.5,
                  lineHeight: 1.8,
                  color: 'var(--stone)',
                }}
              >
                <p>
                  Mộc Nhiên Dining mở cửa năm 2020 tại con đường rợp bóng cây Pasteur giữa trung tâm Quận 1, với bếp mở
                  nhìn thẳng ra bàn ăn. Mỗi sáng rau củ lên từ Đà Lạt, hải sản từ Nha Trang và gia vị từ Ninh Bình —
                  thực đơn đổi theo từng mùa.
                </p>
                <p>
                  Bếp trưởng Trần Minh Khôi nấu theo lối Việt Nam đương đại: ít đường, nhiều thảo mộc, để nguyên liệu
                  lên tiếng. Hệ thống đặt bàn trực tuyến &amp; trợ lý AI 24/7 giúp bạn giữ đúng vị trí yêu thích chỉ
                  trong vài giây.
                </p>
              </div>

              <dl className="about-specs">
                <div className="about-spec-row">
                  <dt className="caps-sm" style={{ color: 'var(--stone)' }}>Giờ mở cửa</dt>
                  <dd className="num" style={{ margin: 0, fontWeight: 600 }}>11:30 – 14:30 · 17:30 – 23:00</dd>
                </div>
                <div className="about-spec-row">
                  <dt className="caps-sm" style={{ color: 'var(--stone)' }}>Ngày nghỉ</dt>
                  <dd style={{ margin: 0, fontWeight: 600 }}>Thứ Hai</dd>
                </div>
                <div className="about-spec-row">
                  <dt className="caps-sm" style={{ color: 'var(--stone)' }}>Địa chỉ</dt>
                  <dd style={{ margin: 0, fontWeight: 600 }}>18 Pasteur, Phường Bến Nghé, Quận 1, TP. HCM</dd>
                </div>
                <div className="about-spec-row">
                  <dt className="caps-sm" style={{ color: 'var(--stone)' }}>Điện thoại</dt>
                  <dd className="num" style={{ margin: 0, fontWeight: 600 }}>028 7300 2688</dd>
                </div>
                <div className="about-spec-row">
                  <dt className="caps-sm" style={{ color: 'var(--stone)' }}>Sức chứa</dt>
                  <dd className="num" style={{ margin: 0, fontWeight: 600 }}>14 bàn · 56 chỗ · 3 phòng VIP 6–8 khách</dd>
                </div>
              </dl>

              <div style={{ marginTop: 26, display: 'flex', flexWrap: 'wrap', gap: 12 }}>
                <a
                  href="https://maps.google.com/?q=18+Pasteur,+Quan+1,+TP+HCM"
                  target="_blank"
                  rel="noreferrer"
                  className="btn-outline"
                >
                  <MapPin size={15} /> Mở bản đồ
                </a>
                <a href="tel:02873002688" className="btn-outline num">
                  <Phone size={15} /> 028 7300 2688
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Dark CTA Banner */}
      <section className="cta-dark-banner">
        <img
          src="https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=1400&q=80"
          alt=""
          aria-hidden="true"
        />
        <div className="container" style={{ position: 'relative', zIndex: 1 }}>
          <div style={{ maxWidth: 620 }}>
            <p className="caps" style={{ color: '#D9B877' }}>
              Đặt bàn trực tiếp 24/7
            </p>
            <h2
              className="font-display"
              style={{ marginTop: 14, fontSize: 'clamp(2rem, 4vw, 3.3rem)', lineHeight: 1.06, color: '#FAF9F6' }}
            >
              Bàn tối nay <em style={{ fontStyle: 'italic', color: '#D9B877' }}>còn trống?</em>
            </h2>
            <p style={{ marginTop: 16, fontSize: 15, lineHeight: 1.75, color: 'rgba(250,249,246,0.78)' }}>
              Chọn ngày, khung giờ và vị trí ngay trên sơ đồ 14 bàn hoặc trò chuyện cùng Trợ lý AI — xác nhận giữ chỗ
              tức thì, không lo trùng bàn.
            </p>
            <div style={{ marginTop: 26, display: 'flex', flexWrap: 'wrap', gap: 12 }}>
              <a href="#dat-ban" className="btn-gold">
                Đặt bàn ngay
              </a>
              <a
                href="tel:02873002688"
                className="btn-outline num"
                style={{ background: 'transparent', color: '#FAF9F6', borderColor: 'rgba(250,249,246,0.35)' }}
              >
                028 7300 2688
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="site-footer">
        <div className="container">
          <div className="footer-grid">
            <div>
              <BrandLogo dark />
              <p style={{ marginTop: 18, maxWidth: 300, fontSize: 13.5, lineHeight: 1.7, color: 'rgba(250,249,246,0.62)' }}>
                Nhà hàng 14 bàn tại trung tâm Quận 1. Thực đơn theo mùa, đặt món trước, đặt cọc giữ bàn minh bạch &amp;
                trợ lý ẩm thực 24/7.
              </p>
            </div>

            <div>
              <h3 className="caps-sm" style={{ color: 'rgba(250,249,246,0.5)' }}>Giờ mở cửa</h3>
              <ul className="footer-list num">
                <li>Thứ Ba – Chủ Nhật</li>
                <li>11:30 – 14:30</li>
                <li>17:30 – 23:00</li>
                <li>Thứ Hai — nghỉ</li>
              </ul>
            </div>

            <div>
              <h3 className="caps-sm" style={{ color: 'rgba(250,249,246,0.5)' }}>Liên hệ</h3>
              <ul className="footer-list num">
                <li>18 Pasteur, Phường Bến Nghé</li>
                <li>Quận 1, TP. Hồ Chí Minh</li>
                <li><a href="tel:02873002688">028 7300 2688</a></li>
                <li><a href="mailto:datban@mocnhien.dining">datban@mocnhien.dining</a></li>
              </ul>
            </div>

            <div>
              <h3 className="caps-sm" style={{ color: 'rgba(250,249,246,0.5)' }}>Điều hướng</h3>
              <ul className="footer-list">
                <li><a href="#so-do-ban">Sơ đồ bàn</a></li>
                <li><a href="#thuc-don">Thực đơn đặt trước</a></li>
                <li><a href="#tra-cuu">Tra cứu đặt chỗ</a></li>
                <li><a href="#dat-tiec">Đặt tiệc &amp; Sự kiện</a></li>
                <li><a href="#danh-gia">Đánh giá nhà hàng</a></li>
                <li>
                  <button
                    type="button"
                    onClick={onOpenAdmin}
                    style={{ background: 'none', border: 'none', color: '#D9B877', padding: 0, fontWeight: 600 }}
                  >
                    Cổng Quản lý &amp; Bếp →
                  </button>
                </li>
              </ul>
            </div>
          </div>

          <div
            style={{
              marginTop: 44,
              paddingTop: 22,
              borderTop: '1px solid rgba(255,255,255,0.14)',
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              gap: 12,
              fontSize: 12,
              color: 'rgba(250,249,246,0.45)',
            }}
          >
            <p className="num">© 2026 Mộc Nhiên Dining · QL09-W Restaurant AI Reservation</p>
            <p>Quận 1 · TP. Hồ Chí Minh</p>
          </div>
        </div>
      </footer>
    </>
  );
}
