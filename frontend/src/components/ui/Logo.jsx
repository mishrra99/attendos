import React from 'react';

export default function Logo({ className = '', iconOnly = false, size = 'normal' }) {
  const iconSize = size === 'large' ? 'w-10 h-10' : size === 'small' ? 'w-7 h-7' : 'w-9 h-9';
  const textSize = size === 'large' ? 'text-2xl' : size === 'small' ? 'text-lg' : 'text-xl';

  return (
    <div className={`flex items-center gap-3 select-none ${className}`}>
      {/* Tactile Ceramic Biometric Hexagon Mark */}
      <div
        className={`relative flex items-center justify-center ${iconSize} rounded-xl bg-[var(--surface)] border border-[var(--border)] transition-all duration-300`}
        style={{ boxShadow: 'var(--nm-out-sm)' }}
      >
        <div className="w-full h-full rounded-[11px] flex items-center justify-center relative overflow-hidden">
          <svg
            className="w-3/5 h-3/5 relative z-10"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M12 2L20.5 7V17L12 22L3.5 17V7L12 2Z" stroke="var(--accent)" strokeWidth="2" />
            <path d="M8.5 13.5L11 16L15.5 9" stroke="var(--sage)" strokeWidth="2.4" />
          </svg>
        </div>
      </div>

      {!iconOnly && (
        <span className={`font-outfit font-semibold tracking-tight ${textSize} text-theme-primary flex items-center`}>
          Attend<span className="text-[var(--accent)] ml-0.5">OS</span>
          <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent)] ml-1 inline-block" />
        </span>
      )}
    </div>
  );
}
