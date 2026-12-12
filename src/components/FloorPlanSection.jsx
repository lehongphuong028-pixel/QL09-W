import React from 'react';
import {
  Armchair,
  ArrowRight,
  CalendarDays,
  Clock,
  Leaf,
  MousePointer2,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { formatDateVi, formatVnd } from '../api.js';

const GARDEN_TREES = [
  { x: 972, y: 145, r: 18 },
  { x: 976, y: 248, r: 14 },
  { x: 970, y: 358, r: 20 },
  { x: 975, y: 472, r: 15 },
  { x: 968, y: 566, r: 19 },
  { x: 682, y: 596, r: 16 },
  { x: 912, y: 596, r: 15 },
];

function CircleTableChairs({ x, y, capacity, r, isSelected, isBooked }) {
  const angles = capacity === 2 ? [0, 180] : [0, 90, 180, 270];
  const strokeMain = isSelected ? '#B48A3E' : isBooked ? '#A8A29E' : '#C9B99B';
  const strokeBack = isSelected ? '#9E7429' : isBooked ? '#A8A29E' : '#B48A3E';
  const fill = isBooked ? '#E7E5E4' : '#FFFDF9';
  const offset = r + 9;

  return angles.map((angle) => (
    <g key={angle} transform={`rotate(${angle} ${x} ${y})`}>
      <path
        d={`M ${x - 12} ${y - offset} Q ${x} ${y - offset - 8} ${x + 12} ${y - offset} L ${x + 10} ${y - offset + 5} Q ${x} ${y - offset + 2} ${x - 10} ${y - offset + 5} Z`}
        fill={fill}
        stroke={strokeMain}
        strokeWidth="1"
      />
      <path
        d={`M ${x - 13} ${y - offset - 1} Q ${x} ${y - offset - 11} ${x + 13} ${y - offset - 1}`}
        fill="none"
        stroke={strokeBack}
        strokeOpacity={isBooked ? 0.35 : 0.7}
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </g>
  ));
}

function RectTableChairs({ x, y, capacity, isSelected, isBooked }) {
  const perSide = capacity / 2;
  const spacing = perSide === 3 ? 35 : 30;
  const startX = x - ((perSide - 1) * spacing) / 2;
  const strokeMain = isSelected ? '#B48A3E' : isBooked ? '#A8A29E' : '#C9B99B';
  const strokeBack = isSelected ? '#9E7429' : isBooked ? '#A8A29E' : '#B48A3E';
  const fill = isBooked ? '#E7E5E4' : '#FFFDF9';

  const items = [];
  for (let i = 0; i < perSide; i++) {
    const cx = startX + i * spacing;
    // Top chair
    items.push(
      <g key={`t-${i}`}>
        <path
          d={`M ${cx - 11} ${y - 41} Q ${cx} ${y - 48} ${cx + 11} ${y - 41} L ${cx + 9} ${y - 37} Q ${cx} ${y - 39} ${cx - 9} ${y - 37} Z`}
          fill={fill}
          stroke={strokeMain}
          strokeWidth="1"
        />
        <path
          d={`M ${cx - 12} ${y - 42} Q ${cx} ${y - 50} ${cx + 12} ${y - 42}`}
          fill="none"
          stroke={strokeBack}
          strokeOpacity={isBooked ? 0.35 : 0.7}
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </g>
    );
    // Bottom chair
    items.push(
      <g key={`b-${i}`}>
        <path
          d={`M ${cx - 11} ${y + 41} Q ${cx} ${y + 48} ${cx + 11} ${y + 41} L ${cx + 9} ${y + 37} Q ${cx} ${y + 39} ${cx - 9} ${y + 37} Z`}
          fill={fill}
          stroke={strokeMain}
          strokeWidth="1"
        />
        <path
          d={`M ${cx - 12} ${y + 42} Q ${cx} ${y + 50} ${cx + 12} ${y + 42}`}
          fill="none"
          stroke={strokeBack}
          strokeOpacity={isBooked ? 0.35 : 0.7}
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </g>
    );
  }
  return items;
}

export default function FloorPlanSection({
  date,
  timeSlot,
  guests,
  zoneFilter,
  onZoneChange,
  tables,
  loading,
  selectedTable,
  onSelectTable,
  onRefresh,
  onContinueBooking,
}) {
  const availableCount = tables.filter((t) => t.status === 'available').length;

  const zoneTabs = [
    { id: 'all', label: 'Tất cả', count: 14 },
    { id: 'main', label: 'Sảnh chính', count: 6 },
    { id: 'garden', label: 'Sân vườn', count: 5 },
    { id: 'vip', label: 'Phòng VIP', count: 3 },
  ];

  return (
    <section id="so-do-ban" aria-label="Chọn vị trí bàn" className="section-block bg-cream">
      <div className="container">
        <header>
          <div className="section-eyebrow">
            <span className="caps num" style={{ color: 'var(--gold-ink)' }}>
              01
            </span>
            <span className="eyebrow-line" aria-hidden="true" />
            <span className="caps" style={{ color: 'var(--stone)' }}>
              Không gian của bạn
            </span>
            <span className="eyebrow-note">14 bàn · 3 không gian · kiểm tra trống thực tế, chống trùng bàn</span>
          </div>
          <h2 className="section-title">
            Chọn vị trí <em>bàn</em>
          </h2>
          <p className="section-lead">
            Bên khung cửa kính, giữa khu vườn nhiệt đới hay trong một phòng VIP yên tĩnh — nhấp trực tiếp lên sơ đồ để
            xem không gian và giữ chỗ ngay.
          </p>
        </header>

        {/* Summary Strip */}
        <div className="summary-strip">
          <div>
            <p className="caps-sm" style={{ color: 'var(--stone)' }}>
              Ngày dùng bữa
            </p>
            <p className="summary-value num">{formatDateVi(date)}</p>
          </div>
          <div>
            <p className="caps-sm" style={{ color: 'var(--stone)' }}>
              Khung giờ
            </p>
            <p className="summary-value num">{timeSlot}</p>
          </div>
          <div>
            <p className="caps-sm" style={{ color: 'var(--stone)' }}>
              Số khách
            </p>
            <p className="summary-value num">{guests} người</p>
          </div>
          <div>
            <p className="caps-sm" style={{ color: 'var(--stone)' }}>
              Bàn trống phù hợp
            </p>
            <p className="summary-value num" style={{ color: availableCount > 0 ? '#047857' : '#be123c' }}>
              {loading ? 'Đang tải…' : `${availableCount} / ${tables.length} bàn`}
            </p>
          </div>
          <button type="button" className="btn-outline" onClick={onRefresh} disabled={loading}>
            <RefreshCw size={14} className={loading ? 'spin' : ''} />
            Cập nhật
          </button>
        </div>

        {/* Zone tabs + Legend */}
        <div className="floor-toolbar">
          <div role="tablist" aria-label="Chọn khu vực nhà hàng" className="zone-tabs">
            {zoneTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={zoneFilter === tab.id}
                className={`zone-tab ${zoneFilter === tab.id ? 'active' : ''}`}
                onClick={() => onZoneChange(tab.id)}
              >
                <span>{tab.label}</span>
                <span className="zone-tab-count num">{tab.count}</span>
              </button>
            ))}
          </div>

          <ul className="legend-list" aria-label="Chú thích trạng thái bàn">
            <li className="legend-item">
              <span className="legend-dot" style={{ background: '#FFFDF9', border: '1.5px solid #B48A3E' }} />
              Trống
            </li>
            <li className="legend-item">
              <span className="legend-dot" style={{ background: '#B48A3E' }} />
              Đang chọn
            </li>
            <li className="legend-item">
              <span className="legend-dot" style={{ background: '#D6D3D1' }} />
              Đã đặt
            </li>
            <li className="legend-item">
              <span className="legend-dot" style={{ background: '#F5F5F4', border: '1px dashed #A8A29E' }} />
              Chưa đủ chỗ
            </li>
          </ul>
        </div>

        {/* SVG Floor Plan + Concierge Preview */}
        <div className="floor-grid">
          <div>
            <div className="floor-card">
              <div className="floor-card-head">
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ width: 7, height: 7, borderRadius: '50%', background: 'var(--champagne)' }} />
                  <strong style={{ color: 'var(--ink)' }}>Mặt bằng tầng trệt · Mộc Nhiên Dining</strong>
                </div>
                <span className="num" style={{ color: 'var(--stone)', fontSize: 11.5 }}>
                  14 bàn · 56 chỗ
                </span>
              </div>

              <div className="floor-canvas-wrap">
                <div className="floor-canvas-inner">
                  <svg
                    viewBox="0 0 1040 700"
                    style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none' }}
                    role="group"
                    aria-label="Sơ đồ 14 bàn tại Sảnh chính, Sân vườn và Phòng VIP"
                  >
                    <defs>
                      <pattern id="mn-dots" width="18" height="18" patternUnits="userSpaceOnUse">
                        <circle cx="9" cy="9" r="0.85" fill="#C9C1B4" opacity="0.45" />
                      </pattern>
                      <linearGradient id="mn-stone-bar" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#FDFCF9" />
                        <stop offset="50%" stopColor="#F3EFE7" />
                        <stop offset="100%" stopColor="#FAF7F1" />
                      </linearGradient>
                      <linearGradient id="mn-gold-selected" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#CFA556" />
                        <stop offset="100%" stopColor="#9E7429" />
                      </linearGradient>
                      <filter id="mn-table-shadow" x="-25%" y="-25%" width="150%" height="160%">
                        <feDropShadow dx="0" dy="4" stdDeviation="5" floodColor="#18181B" floodOpacity="0.06" />
                      </filter>
                      <filter id="mn-gold-glow" x="-35%" y="-35%" width="170%" height="180%">
                        <feDropShadow dx="0" dy="8" stdDeviation="9" floodColor="#B48A3E" floodOpacity="0.38" />
                      </filter>
                      <filter id="mn-tree-shadow" x="-30%" y="-30%" width="160%" height="160%">
                        <feDropShadow dx="0" dy="4" stdDeviation="4" floodColor="#4B5D44" floodOpacity="0.14" />
                      </filter>
                    </defs>

                    <rect x="0" y="0" width="1040" height="700" fill="#F7F4EF" />
                    <rect x="0" y="0" width="1040" height="700" fill="url(#mn-dots)" />

                    {/* Zone Backgrounds */}
                    <rect
                      x="40"
                      y="70"
                      width="580"
                      height="375"
                      rx="4"
                      fill="#FAF7F2"
                      fillOpacity={zoneFilter === 'all' || zoneFilter === 'main' ? 0.95 : 0.4}
                    />
                    <rect
                      x="640"
                      y="70"
                      width="360"
                      height="555"
                      rx="8"
                      fill="#F1F5EE"
                      fillOpacity={zoneFilter === 'all' || zoneFilter === 'garden' ? 1 : 0.4}
                      stroke="#97A88C"
                      strokeWidth="1.1"
                      strokeDasharray="4 6"
                    />
                    <g opacity={zoneFilter === 'all' || zoneFilter === 'vip' ? 1 : 0.45}>
                      <rect
                        x="40"
                        y="445"
                        width="580"
                        height="180"
                        rx="4"
                        fill="#F9F5EE"
                        stroke="#B48A3E"
                        strokeOpacity="0.45"
                        strokeWidth="1.2"
                      />
                      <rect
                        x="46"
                        y="451"
                        width="568"
                        height="168"
                        rx="2"
                        fill="none"
                        stroke="#B48A3E"
                        strokeOpacity="0.2"
                        strokeWidth="0.9"
                      />
                    </g>

                    {/* Architectural Windows & Walls */}
                    <g fill="none" stroke="#C6BEB0" strokeWidth="1">
                      <path d="M72 70H595M72 76H595" />
                      <path d="M72 67V79M202 67V79M333 67V79M464 67V79M595 67V79" />
                    </g>
                    <text x="333" y="42" textAnchor="middle" fill="#64748B" fontSize="10" letterSpacing="1.6">
                      CỬA SỔ KÍNH TOÀN CẢNH
                    </text>

                    <g stroke="#C6BEB0" strokeWidth="1.4" fill="none" strokeLinecap="square">
                      <path d="M72 70H40V263M40 332V625H620M595 70H620V267M620 335V625" />
                      <path d="M40 445H110M175 445H300M365 445H490M555 445H620" />
                      <path d="M239 479V625M429 479V625" stroke="#B48A3E" strokeOpacity="0.34" />
                    </g>

                    {/* Entrance */}
                    <g stroke="#B6B0A5" strokeWidth="1" fill="none">
                      <path d="M40 332H104" />
                      <path d="M104 332A66 66 0 0 0 40 266" strokeDasharray="3 4" />
                      <path d="M9 297H33M26 291L33 297L26 303" />
                    </g>
                    <text
                      x="25"
                      y="297"
                      transform="rotate(-90 25 297) translate(0 -12)"
                      textAnchor="middle"
                      fill="#64748B"
                      fontSize="10"
                      letterSpacing="1.5"
                    >
                      LỐI VÀO
                    </text>

                    {/* VIP Door Arcs */}
                    <g stroke="#C6BEB0" strokeWidth="1" fill="none">
                      <path d="M617 267V310M623 291V335M610 267H630M610 335H630" />
                      <path d="M110 445V480M110 480A35 35 0 0 0 145 445" strokeDasharray="2 4" opacity="0.7" />
                      <path d="M300 445V480M300 480A35 35 0 0 0 335 445" strokeDasharray="2 4" opacity="0.7" />
                      <path d="M490 445V480M490 480A35 35 0 0 0 525 445" strokeDasharray="2 4" opacity="0.7" />
                    </g>

                    {/* Zone Labels */}
                    <text x="77" y="103" fill="#64748B" fontSize="12" fontWeight="600" letterSpacing="2.6">
                      SẢNH CHÍNH
                    </text>
                    <text x="77" y="122" fill="#78716C" fontSize="10">
                      06 bàn · không gian trong nhà
                    </text>

                    <text x="676" y="113" fill="#5F7056" fontSize="12" fontWeight="600" letterSpacing="2.6">
                      SÂN VƯỜN
                    </text>
                    <text x="676" y="132" fill="#6E7F65" fontSize="10">
                      05 bàn · ngoài trời có mái che
                    </text>

                    <text x="70" y="480" fill="#8A6A2F" fontSize="12" fontWeight="600" letterSpacing="2.6">
                      PHÒNG VIP
                    </text>

                    {/* Central Bar */}
                    <g>
                      <rect
                        x="244"
                        y="242"
                        width="172"
                        height="46"
                        rx="23"
                        fill="url(#mn-stone-bar)"
                        stroke="#B48A3E"
                        strokeOpacity="0.4"
                        strokeWidth="1.2"
                        filter="url(#mn-table-shadow)"
                      />
                      <text
                        x="330"
                        y="269"
                        textAnchor="middle"
                        fill="#57534E"
                        fontSize="10"
                        fontWeight="600"
                        letterSpacing="1.6"
                      >
                        QUẦY BAR TRUNG TÂM
                      </text>
                    </g>

                    {/* Garden Trees */}
                    {GARDEN_TREES.map((tree, idx) => (
                      <g key={idx} transform={`translate(${tree.x} ${tree.y})`} filter="url(#mn-tree-shadow)">
                        <circle r={tree.r} fill="#DCE5D4" stroke="#B7C6AC" strokeWidth="1" />
                        <circle r={tree.r * 0.68} fill="#E6EDE0" opacity="0.85" />
                        <circle r={tree.r * 0.3} fill="#C6D4BC" opacity="0.7" />
                      </g>
                    ))}

                    {/* 14 Interactive Tables */}
                    {tables.map((t) => {
                      const isDimmed = zoneFilter !== 'all' && t.zone !== zoneFilter;
                      const isSelected = selectedTable?.id === t.id;
                      const isBooked = t.status === 'booked';
                      const isTooSmall = t.status === 'too_small';
                      const canSelect = t.status === 'available';

                      const bodyFill = isSelected
                        ? 'url(#mn-gold-selected)'
                        : isBooked
                          ? '#E5E2DC'
                          : isTooSmall
                            ? '#F5F4F0'
                            : '#FFFDF9';

                      const bodyStroke = isSelected
                        ? '#9E7429'
                        : isBooked
                          ? '#D6D3D1'
                          : isTooSmall
                            ? '#D6D3D1'
                            : 'rgba(180, 138, 62, 0.45)';

                      const textMain = isSelected ? '#FFFFFF' : isBooked || isTooSmall ? '#78716C' : '#18181B';
                      const textSub = isSelected ? 'rgba(255,255,255,0.88)' : '#78716C';

                      return (
                        <g
                          key={t.id}
                          role="button"
                          tabIndex={canSelect ? 0 : -1}
                          aria-disabled={!canSelect}
                          aria-pressed={isSelected}
                          aria-label={`${t.code}, ${t.capacity} người, ${t.zoneLabel}, ${
                            isBooked ? 'đã đặt' : isTooSmall ? 'không đủ chỗ' : 'còn trống'
                          }`}
                          className={`floor-table ${isSelected ? 'selected' : t.status}`}
                          style={{
                            transformOrigin: `${t.x}px ${t.y}px`,
                            opacity: isDimmed ? 0.22 : isTooSmall ? 0.55 : 1,
                          }}
                          onClick={() => {
                            if (canSelect) onSelectTable(t);
                          }}
                          onKeyDown={(e) => {
                            if (canSelect && (e.key === 'Enter' || e.key === ' ')) {
                              e.preventDefault();
                              onSelectTable(t);
                            }
                          }}
                        >
                          {t.shape === 'circle' ? (
                            <>
                              <CircleTableChairs
                                x={t.x}
                                y={t.y}
                                r={t.r}
                                capacity={t.capacity}
                                isSelected={isSelected}
                                isBooked={isBooked}
                              />
                              <circle
                                cx={t.x}
                                cy={t.y}
                                r={t.r}
                                fill={bodyFill}
                                stroke={bodyStroke}
                                strokeWidth={isSelected ? 2 : 1.3}
                                strokeDasharray={isTooSmall ? '4 3' : undefined}
                                filter={isSelected ? 'url(#mn-gold-glow)' : 'url(#mn-table-shadow)'}
                              />
                            </>
                          ) : (
                            <>
                              <RectTableChairs
                                x={t.x}
                                y={t.y}
                                capacity={t.capacity}
                                isSelected={isSelected}
                                isBooked={isBooked}
                              />
                              <rect
                                x={t.x - t.w / 2}
                                y={t.y - t.h / 2}
                                width={t.w}
                                height={t.h}
                                rx="10"
                                fill={bodyFill}
                                stroke={bodyStroke}
                                strokeWidth={isSelected ? 2 : 1.3}
                                strokeDasharray={isTooSmall ? '4 3' : undefined}
                                filter={isSelected ? 'url(#mn-gold-glow)' : 'url(#mn-table-shadow)'}
                              />
                            </>
                          )}

                          <text
                            x={t.x}
                            y={t.y - 2}
                            textAnchor="middle"
                            fill={textMain}
                            fontSize="16.5"
                            fontWeight="700"
                            pointerEvents="none"
                          >
                            {t.code}
                          </text>
                          <text
                            x={t.x}
                            y={t.y + 17}
                            textAnchor="middle"
                            fill={textSub}
                            fontSize="11.5"
                            pointerEvents="none"
                          >
                            {isBooked ? 'Đã đặt' : `${t.capacity} người`}
                          </text>
                        </g>
                      );
                    })}

                    {/* Footer architectural line */}
                    <path d="M40 657H1000" stroke="#E2DDD3" strokeWidth="1" />
                    <text x="40" y="682" fill="#64748B" fontSize="10" letterSpacing="1.5">
                      MỘC NHIÊN DINING · MẶT BẰNG TẦNG TRỆT
                    </text>
                    <text x="1000" y="682" textAnchor="end" fill="#64748B" fontSize="10" letterSpacing="1.5">
                      14 BÀN · 56 CHỖ
                    </text>
                  </svg>
                </div>
              </div>

              <div className="floor-card-foot">
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <MousePointer2 size={14} /> Nhấp vào bàn trống để chọn vị trí
                </span>
                <span className="num" style={{ color: 'var(--gold-ink)', fontWeight: 600 }}>
                  {availableCount} bàn phù hợp cho {guests} khách lúc {timeSlot}
                </span>
              </div>
            </div>

            <p style={{ marginTop: 14, display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, color: 'var(--stone)' }}>
              <Leaf size={14} style={{ color: 'var(--gold-ink)' }} />
              Hệ thống tự động khóa bàn theo khung giờ &amp; ngăn trùng bàn khi hai khách đặt cùng lúc.
            </p>
          </div>

          {/* Right Sidebar: Concierge Preview */}
          <aside className="concierge-card" aria-label="Thông tin bàn đã chọn">
            <div className="concierge-head">
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 700 }}>
                <Armchair size={16} style={{ color: 'var(--gold-ink)' }} />
                Concierge Preview
              </span>
              <span className="caps-sm" style={{ color: selectedTable ? 'var(--gold-ink)' : 'var(--stone)' }}>
                {selectedTable ? selectedTable.code : 'Chưa chọn'}
              </span>
            </div>

            {selectedTable ? (
              <div style={{ marginTop: 18 }}>
                <div className="concierge-visual">
                  <span className="concierge-pill">{selectedTable.zoneLabel}</span>
                  <div>
                    <p className="font-display" style={{ fontSize: 20 }}>
                      {selectedTable.name}
                    </p>
                    <p style={{ marginTop: 2, fontSize: 11.5, color: 'rgba(250,249,246,0.78)' }}>
                      {selectedTable.view}
                    </p>
                  </div>
                </div>

                <p style={{ marginTop: 16, fontSize: 13, lineHeight: 1.65, color: 'var(--stone)' }}>
                  {selectedTable.description}
                </p>

                <div className="feature-chips">
                  {(selectedTable.features || []).map((f) => (
                    <span key={f} className="feature-chip">
                      {f}
                    </span>
                  ))}
                </div>

                <div
                  style={{
                    marginTop: 18,
                    padding: 14,
                    borderRadius: 12,
                    background: 'var(--cream)',
                    border: '1px solid var(--hairline)',
                    display: 'grid',
                    gap: 8,
                    fontSize: 12.5,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--stone)' }}>Sức chứa tối đa</span>
                    <strong className="num">{selectedTable.capacity} khách</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--stone)' }}>Khung giờ giữ bàn</span>
                    <strong className="num">
                      {timeSlot} · {date}
                    </strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--stone)' }}>Cọc giữ bàn cơ bản</span>
                    <strong className="num" style={{ color: 'var(--gold-ink)' }}>
                      {formatVnd(selectedTable.depositBase)}
                    </strong>
                  </div>
                </div>

                <button
                  type="button"
                  className="btn-gold btn-gold-rect"
                  style={{ width: '100%', marginTop: 16 }}
                  onClick={onContinueBooking}
                >
                  <span>Đặt bàn {selectedTable.code} ngay</span>
                  <ArrowRight size={16} />
                </button>
              </div>
            ) : (
              <div>
                <div className="concierge-visual">
                  <span className="concierge-pill">Quận 1 · Sài Gòn</span>
                  <div>
                    <p className="font-display" style={{ fontSize: 18 }}>
                      Không gian Mộc Nhiên
                    </p>
                    <p style={{ marginTop: 2, fontSize: 12, color: 'rgba(250,248,244,0.78)' }}>
                      Kiến trúc gỗ sồi &amp; ánh sáng ấm
                    </p>
                  </div>
                </div>

                <div style={{ marginTop: 20, textAlign: 'center' }}>
                  <h3 style={{ fontSize: 23 }}>Một góc dành cho bạn</h3>
                  <p style={{ marginTop: 8, fontSize: 12.5, lineHeight: 1.7, color: 'var(--stone)' }}>
                    Chọn một bàn trống trên sơ đồ để xem không gian, đặc điểm vị trí, mức đặt cọc và giữ chỗ ngay.
                  </p>
                </div>
              </div>
            )}

            <div
              style={{
                marginTop: 18,
                paddingTop: 14,
                borderTop: '1px solid var(--hairline)',
                display: 'flex',
                alignItems: 'flex-start',
                gap: 8,
                fontSize: 11.5,
                color: 'var(--stone)',
              }}
            >
              <ShieldCheck size={15} style={{ color: 'var(--gold-ink)', flexShrink: 0, marginTop: 2 }} />
              <p>
                Giữ bàn thêm 15 phút &amp; giảm hủy đột xuất nhờ đặt cọc minh bạch. Đã đặt?{' '}
                <a href="#tra-cuu" style={{ color: 'var(--ink)', fontWeight: 600, textDecoration: 'underline' }}>
                  Tra cứu đặt chỗ
                </a>
              </p>
            </div>
          </aside>
        </div>

        {/* 3 Policies */}
        <div className="policy-grid">
          <div className="policy-item">
            <CalendarDays size={19} style={{ color: 'var(--gold-ink)', flexShrink: 0, marginTop: 2 }} />
            <div>
              <h3>Giữ bàn thêm 15 phút</h3>
              <p>Nhà hàng giữ bàn tối đa 15 phút sau giờ hẹn và chuẩn bị sẵn món đặt trước đúng thời điểm bạn tới.</p>
            </div>
          </div>
          <div className="policy-item">
            <Sparkles size={19} style={{ color: 'var(--gold-ink)', flexShrink: 0, marginTop: 2 }} />
            <div>
              <h3>Không gian cho mọi dịp</h3>
              <p>Bàn tròn 2–4 khách, sân vườn thoáng mát và 3 phòng VIP riêng tư 6–8 khách (hỗ trợ đặt tiệc đến 56 khách).</p>
            </div>
          </div>
          <div className="policy-item">
            <Clock size={19} style={{ color: 'var(--gold-ink)', flexShrink: 0, marginTop: 2 }} />
            <div>
              <h3>Hoàn cọc minh bạch</h3>
              <p>Hoàn 100% tiền cọc hoặc đổi giờ miễn phí khi khách báo trước giờ hẹn tối thiểu 2 tiếng.</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
