import React from 'react';

export default function BrandLogo({ dark = false }) {
  const accent = dark ? '#E0B96B' : '#B58432';
  const ink = dark ? '#FAF8F4' : '#18181B';
  const sub = dark ? 'rgba(250, 248, 244, 0.62)' : '#6B6660';

  return (
    <span className="brand-link">
      {/* Biểu trưng bát giác Art-Deco + chén ẩm thực & vầng thái dương hoàn toàn mới */}
      <svg
        viewBox="0 0 48 48"
        width="38"
        height="38"
        style={{ color: accent, flexShrink: 0 }}
        fill="none"
        role="img"
        aria-label="Mộc Nhiên Dining"
      >
        {/* Khung bát giác kép sang trọng */}
        <polygon
          points="15,3 33,3 45,15 45,33 33,45 15,45 3,33 3,15"
          stroke="currentColor"
          strokeWidth="1.4"
          opacity="0.85"
        />
        <polygon
          points="17,7.5 31,7.5 40.5,17 40.5,31 31,40.5 17,40.5 7.5,31 7.5,17"
          stroke="currentColor"
          strokeWidth="0.9"
          opacity="0.35"
        />
        {/* Đường vòm ánh dương & hơi ấm bếp mở */}
        <path
          d="M17.5 22.5C17.5 18.6 20.4 15.5 24 15.5C27.6 15.5 30.5 18.6 30.5 22.5"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <circle cx="24" cy="12" r="1.6" fill="currentColor" />
        {/* Chữ N-V cách điệu thành dáng bát ẩm thực thanh nhã */}
        <path
          d="M14.5 25.5H33.5C32.4 30.9 28.6 34.5 24 34.5C19.4 34.5 15.6 30.9 14.5 25.5Z"
          fill="currentColor"
          fillOpacity="0.16"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <path d="M19.5 37H28.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>

      <span className="brand-wordmark">
        <span className="brand-name" style={{ color: ink }}>
          MỘC NHIÊN
        </span>
        <span className="caps-sm brand-sub" style={{ color: sub }}>
          Fine Dining
        </span>
      </span>
    </span>
  );
}
