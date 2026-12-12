import React, { useState } from 'react';
import { BadgeCheck, Send, Star } from 'lucide-react';
import { api } from '../api.js';

export default function ReviewsSection({ reviewsData, onReviewCreated }) {
  const [starFilter, setStarFilter] = useState(0);
  const [customerName, setCustomerName] = useState('');
  const [reservationCode, setReservationCode] = useState('');
  const [rating, setRating] = useState(5);
  const [favoriteDish, setFavoriteDish] = useState('');
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState('');

  const { summary, reviews } = reviewsData || {
    summary: { count: 0, avg: 5, avgFood: 5, avgSpace: 5, avgService: 5, distribution: [] },
    reviews: [],
  };

  const visibleReviews = starFilter === 0 ? reviews : reviews.filter((r) => r.rating === starFilter);

  async function handleSubmit(e) {
    e.preventDefault();
    setMsg('');
    setSubmitting(true);
    try {
      await api.createReview({
        customerName,
        reservationCode,
        rating,
        favoriteDish,
        comment,
      });
      setCustomerName('');
      setReservationCode('');
      setFavoriteDish('');
      setComment('');
      setRating(5);
      setMsg('Cảm ơn bạn đã chia sẻ trải nghiệm tại Mộc Nhiên Dining!');
      onReviewCreated();
    } catch (err) {
      setMsg(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section id="danh-gia" className="section-block bg-white">
      <div className="container">
        <header>
          <div className="section-eyebrow">
            <span className="caps num" style={{ color: 'var(--gold-ink)' }}>
              05
            </span>
            <span className="eyebrow-line" aria-hidden="true" />
            <span className="caps" style={{ color: 'var(--stone)' }}>
              Đánh giá nhà hàng
            </span>
            <span className="eyebrow-note">Xác thực tự động khi khách nhập mã đặt chỗ đã dùng bữa</span>
          </div>
          <h2 className="section-title">
            Cảm nhận từ <em>thực khách</em>
          </h2>
        </header>

        <div className="reviews-layout">
          {/* Left column: Summary + Write Review */}
          <div style={{ display: 'grid', gap: 20 }}>
            <div className="luxury-card" style={{ background: 'var(--cream)' }}>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 12 }}>
                <span className="font-display num" style={{ fontSize: 48, lineHeight: 1, color: 'var(--ink)' }}>
                  {summary.avg}
                </span>
                <div>
                  <div style={{ display: 'flex', gap: 3, color: '#CFA556' }}>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star key={n} size={16} fill="#CFA556" />
                    ))}
                  </div>
                  <p className="num" style={{ marginTop: 4, fontSize: 12.5, color: 'var(--stone)' }}>
                    Dựa trên {summary.count} đánh giá thực tế
                  </p>
                </div>
              </div>

              <div style={{ marginTop: 18, display: 'grid', gap: 8 }}>
                {[
                  { label: 'Chất lượng món ăn', score: summary.avgFood },
                  { label: 'Không gian & Sơ đồ bàn', score: summary.avgSpace },
                  { label: 'Phục vụ & Chuẩn bị bếp', score: summary.avgService },
                ].map((metric) => (
                  <div key={metric.label}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, marginBottom: 4 }}>
                      <span style={{ color: 'var(--stone)' }}>{metric.label}</span>
                      <strong className="num">{metric.score} / 5</strong>
                    </div>
                    <div className="bar-track">
                      <div className="bar-fill" style={{ width: `${(metric.score / 5) * 100}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Review Form */}
            <form className="luxury-card" onSubmit={handleSubmit} style={{ display: 'grid', gap: 12 }}>
              <h3 style={{ fontSize: 20 }}>Gửi đánh giá của bạn</h3>
              {msg && (
                <p style={{ fontSize: 12.5, color: '#047857', background: '#ecfdf5', padding: '8px 12px', borderRadius: 10 }}>
                  {msg}
                </p>
              )}

              <div>
                <label className="caps-sm field-label">Mức độ hài lòng</label>
                <div style={{ display: 'flex', gap: 6 }}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setRating(n)}
                      style={{
                        border: 'none',
                        background: 'transparent',
                        padding: 2,
                        color: n <= rating ? '#CFA556' : '#D6D3D1',
                      }}
                      aria-label={`${n} sao`}
                    >
                      <Star size={24} fill={n <= rating ? '#CFA556' : 'none'} />
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ display: 'grid', gap: 10, gridTemplateColumns: '1fr 1fr' }}>
                <div>
                  <label className="caps-sm field-label">Tên của bạn *</label>
                  <input
                    required
                    className="text-input"
                    placeholder="Anh / Chị..."
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                  />
                </div>
                <div>
                  <label className="caps-sm field-label">Mã đặt chỗ (tùy chọn)</label>
                  <input
                    className="text-input num"
                    placeholder="MN-2841"
                    value={reservationCode}
                    onChange={(e) => setReservationCode(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label className="caps-sm field-label">Món ấn tượng nhất</label>
                <input
                  className="text-input"
                  placeholder="Ví dụ: Cá tuyết đen nướng sốt Miso..."
                  value={favoriteDish}
                  onChange={(e) => setFavoriteDish(e.target.value)}
                />
              </div>

              <div>
                <label className="caps-sm field-label">Chia sẻ trải nghiệm *</label>
                <textarea
                  required
                  rows={3}
                  className="text-input"
                  placeholder="Không gian, món ăn đặt trước và trải nghiệm đặt bàn của bạn..."
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                />
              </div>

              <button type="submit" className="btn-gold btn-gold-rect" disabled={submitting}>
                <Send size={15} /> {submitting ? 'Đang gửi...' : 'Đăng đánh giá'}
              </button>
            </form>
          </div>

          {/* Right column: Reviews List */}
          <div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 18 }}>
              {[0, 5, 4].map((s) => (
                <button
                  key={s}
                  type="button"
                  className={`cat-pill ${starFilter === s ? 'active' : ''}`}
                  style={{ border: starFilter === s ? '1px solid var(--champagne)' : '1px solid var(--hairline)' }}
                  onClick={() => setStarFilter(s)}
                >
                  {s === 0 ? `Tất cả (${reviews.length})` : `${s} sao`}
                </button>
              ))}
            </div>

            <div style={{ display: 'grid', gap: 16 }}>
              {visibleReviews.map((rev) => (
                <article key={rev.id} className="luxury-card">
                  <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 10 }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <strong style={{ fontSize: 15 }}>{rev.customerName}</strong>
                        {rev.verified && (
                          <span className="status-badge emerald" style={{ fontSize: 10.5, padding: '2px 8px' }}>
                            <BadgeCheck size={12} /> Đã dùng bữa ({rev.reservationCode})
                          </span>
                        )}
                      </div>
                      <div style={{ display: 'flex', gap: 3, marginTop: 6, color: '#CFA556' }}>
                        {[1, 2, 3, 4, 5].map((n) => (
                          <Star key={n} size={14} fill={n <= rev.rating ? '#CFA556' : 'none'} />
                        ))}
                      </div>
                    </div>
                    <span className="num" style={{ fontSize: 12, color: 'var(--muted)' }}>
                      {new Date(rev.createdAt).toLocaleDateString('vi-VN')}
                    </span>
                  </div>

                  <p style={{ marginTop: 12, fontSize: 14, lineHeight: 1.7, color: 'var(--stone)' }}>
                    “{rev.comment}”
                  </p>

                  {rev.favoriteDish && (
                    <p style={{ marginTop: 10, fontSize: 12, color: 'var(--gold-ink)', fontWeight: 600 }}>
                      Món yêu thích: {rev.favoriteDish}
                    </p>
                  )}
                </article>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
