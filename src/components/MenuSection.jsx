import React, { useMemo, useState } from 'react';
import { Clock, Minus, Plus, Search, Sparkles, UtensilsCrossed } from 'lucide-react';
import { formatVnd } from '../api.js';

export default function MenuSection({ categories, items, preOrderMap, onChangeQty }) {
  const [activeCat, setActiveCat] = useState('all');
  const [search, setSearch] = useState('');
  const [signatureOnly, setSignatureOnly] = useState(false);

  const countsByCategory = useMemo(() => {
    const map = { all: items.length };
    for (const item of items) {
      map[item.category] = (map[item.category] || 0) + 1;
    }
    return map;
  }, [items]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (activeCat !== 'all' && item.category !== activeCat) return false;
      if (signatureOnly && !item.signature) return false;
      if (q) {
        const hay = `${item.name} ${item.description} ${item.meta} ${(item.tags || []).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, activeCat, signatureOnly, search]);

  const activeCategoryObj = categories.find((c) => c.id === activeCat);

  return (
    <section id="thuc-don" aria-label="Thực đơn đặt trước" className="section-block bg-white" style={{ paddingBottom: 0 }}>
      <div className="container">
        <header>
          <div className="section-eyebrow">
            <span className="caps num" style={{ color: 'var(--gold-ink)' }}>
              02
            </span>
            <span className="eyebrow-line" aria-hidden="true" />
            <span className="caps" style={{ color: 'var(--stone)' }}>
              Thực đơn đặt trước
            </span>
            <span className="eyebrow-note">Đặt món trước giúp bếp sơ chế chuẩn vị &amp; giảm thời gian chờ</span>
          </div>
          <h2 className="section-title">
            Chọn món trước, <em>trọn vẹn bữa tối</em>
          </h2>
        </header>

        <div
          style={{
            marginTop: 18,
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'flex-end',
            justifyContent: 'space-between',
            gap: '12px 32px',
          }}
        >
          <p className="section-lead" style={{ marginTop: 0 }}>
            {items.length} món tinh tuyển thuộc {categories.length} nhóm. Thêm trực tiếp vào đơn đặt trước — những món
            được thực khách yêu thích nhất mang dấu{' '}
            <strong style={{ color: 'var(--gold-ink)' }}>Đặc trưng</strong>.
          </p>
          <p className="num" style={{ fontSize: 13, color: 'var(--stone)' }}>
            Thực đơn theo mùa 6 món <strong style={{ color: 'var(--ink)' }}>1.850.000 ₫</strong> / khách ·{' '}
            <a href="#dat-tiec" style={{ color: 'var(--ink)', fontWeight: 600, textDecoration: 'underline' }}>
              Đặt tiệc riêng
            </a>
          </p>
        </div>
      </div>

      {/* Sticky Category + Search Bar */}
      <div className="menu-sticky-bar">
        <div className="container menu-bar-inner">
          <div className="cat-scroll" role="tablist" aria-label="Nhóm món">
            <button
              type="button"
              role="tab"
              aria-selected={activeCat === 'all'}
              className={`cat-pill ${activeCat === 'all' ? 'active' : ''}`}
              onClick={() => setActiveCat('all')}
            >
              <span>Tất cả</span>
              <span className="num" style={{ fontSize: 11, color: activeCat === 'all' ? 'var(--gold-ink)' : 'var(--muted)' }}>
                {countsByCategory.all || 0}
              </span>
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={activeCat === cat.id}
                className={`cat-pill ${activeCat === cat.id ? 'active' : ''}`}
                onClick={() => setActiveCat(cat.id)}
              >
                <span>{cat.name}</span>
                <span className="num" style={{ fontSize: 11, color: activeCat === cat.id ? 'var(--gold-ink)' : 'var(--muted)' }}>
                  {countsByCategory[cat.id] || 0}
                </span>
              </button>
            ))}
          </div>

          <div className="menu-controls">
            <div className="search-pill">
              <Search size={15} style={{ color: 'var(--gold-ink)', flexShrink: 0 }} />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm tên món, nguyên liệu..."
                aria-label="Tìm tên món, nguyên liệu"
              />
            </div>

            <button
              type="button"
              aria-pressed={signatureOnly}
              className={`sig-toggle ${signatureOnly ? 'active' : ''}`}
              onClick={() => setSignatureOnly((v) => !v)}
            >
              <Sparkles size={14} />
              <span>Đặc trưng</span>
            </button>
          </div>
        </div>
      </div>

      {/* Menu Grid */}
      <div className="container" style={{ paddingTop: 34, paddingBottom: 80 }}>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'flex-end',
            justifyContent: 'space-between',
            gap: 12,
            marginBottom: 28,
          }}
        >
          <div>
            <h3 style={{ fontSize: 'clamp(1.5rem, 2.2vw, 2rem)' }}>
              {activeCategoryObj ? activeCategoryObj.name : 'Toàn bộ thực đơn theo mùa'}
            </h3>
            <p style={{ marginTop: 4, fontSize: 13.5, fontStyle: 'italic', color: 'var(--stone)' }}>
              {activeCategoryObj
                ? activeCategoryObj.subtitle
                : 'Nguyên liệu tuyển chọn mỗi sáng từ Đà Lạt, Nha Trang và Phú Quốc.'}
            </p>
          </div>
          <p className="num" style={{ fontSize: 12.5, color: 'var(--stone)' }}>
            Hiển thị <strong style={{ color: 'var(--ink)' }}>{filtered.length}</strong> / {items.length} món
          </p>
        </div>

        {filtered.length === 0 ? (
          <div
            style={{
              textAlign: 'center',
              padding: '56px 20px',
              borderRadius: 18,
              border: '1px dashed var(--hairline)',
              color: 'var(--stone)',
            }}
          >
            <UtensilsCrossed size={28} style={{ color: 'var(--gold-ink)', marginBottom: 10 }} />
            <p>Không tìm thấy món ăn phù hợp với bộ lọc hiện tại.</p>
          </div>
        ) : (
          <ul className="menu-grid">
            {filtered.map((dish) => {
              const qty = preOrderMap[dish.id] || 0;
              return (
                <li key={dish.id}>
                  <article className="dish-card" style={{ opacity: dish.available ? 1 : 0.55 }}>
                    <div className="dish-img-wrap">
                      <img src={dish.image} alt={dish.name} loading="lazy" />
                      {dish.signature && (
                        <span className="dish-badge">
                          <Sparkles size={11} /> Đặc trưng
                        </span>
                      )}
                      {!dish.available && (
                        <span
                          className="dish-badge"
                          style={{ background: '#18181b', right: 10, left: 'auto' }}
                        >
                          Tạm hết hôm nay
                        </span>
                      )}
                    </div>

                    <div className="dish-header">
                      <h3>{dish.name}</h3>
                      <span className="dish-price num">{formatVnd(dish.price)}</span>
                    </div>

                    <p className="dish-desc">{dish.description}</p>

                    <div className="dish-footer">
                      <span className="dish-meta" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                        <Clock size={12} /> {dish.prepMinutes}p · {dish.meta.split('·')[0].trim()}
                      </span>

                      {dish.available ? (
                        qty > 0 ? (
                          <div className="qty-pill">
                            <button
                              type="button"
                              aria-label={`Giảm ${dish.name}`}
                              onClick={() => onChangeQty(dish.id, qty - 1)}
                            >
                              <Minus size={12} />
                            </button>
                            <span className="num" style={{ fontSize: 12.5, fontWeight: 700, minWidth: 16, textAlign: 'center' }}>
                              {qty}
                            </span>
                            <button
                              type="button"
                              aria-label={`Tăng ${dish.name}`}
                              onClick={() => onChangeQty(dish.id, qty + 1)}
                            >
                              <Plus size={12} />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            className="add-dish-btn"
                            onClick={() => onChangeQty(dish.id, 1)}
                          >
                            <Plus size={13} /> Đặt trước
                          </button>
                        )
                      ) : (
                        <span style={{ fontSize: 11.5, color: 'var(--muted)' }}>Hết món</span>
                      )}
                    </div>
                  </article>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
