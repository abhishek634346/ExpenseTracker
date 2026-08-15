import React from 'react';

const Logo = ({ showText = true, size = 26 }) => {
  return (
    <div className="logo-container" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="#1baf7a"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ flexShrink: 0 }}
      >
        {/* Left Segment */}
        <path d="M 11.5 6.5 A 6.5 6.5 0 0 0 11.5 19.5" />
        {/* Bottom-Right Segment */}
        <path d="M 13.5 19 A 6.5 6.5 0 0 0 17.5 14.5" />
        {/* Top-Right Segment */}
        <path d="M 17.5 11.5 A 6.5 6.5 0 0 0 13.5 7.5" />
        {/* Arrow Shaft */}
        <path d="M 14 11 L 19.5 5.5" />
        {/* Arrow Head */}
        <path d="M 16 5.5 H 19.5 V 9" />
      </svg>
      {showText && (
        <span className="logo-wordmark" style={{ color: '#ffffff', fontSize: '1.25rem', userSelect: 'none', letterSpacing: '-0.025em' }}>
          <strong style={{ fontWeight: 800 }}>Expense</strong>
          <span style={{ fontWeight: 300 }}>Tracker</span>
        </span>
      )}
    </div>
  );
};

export default Logo;
