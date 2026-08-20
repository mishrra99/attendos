import React from 'react';

export default function Logo({ className = '', iconOnly = false, size = 'normal' }) {
  const iconSize = size === 'large' ? 'w-10 h-10' : size === 'small' ? 'w-7 h-7' : 'w-9 h-9';
  const textSize = size === 'large' ? 'text-2xl' : size === 'small' ? 'text-lg' : 'text-xl';

  return (
    <div className={`flex items-center gap-3 select-none ${className}`}>
      {/* High-Tech Biometric Hexagon Logo Mark */}
      <div className={`relative flex items-center justify-center ${iconSize} rounded-xl bg-gradient-to-br from-indigo-600 via-purple-600 to-pink-500 p-0.5 shadow-lg shadow-indigo-500/30 group-hover:shadow-indigo-500/50 transition-all duration-300`}>
        <div className="w-full h-full bg-white/95 dark:bg-slate-950/90 rounded-[10px] flex items-center justify-center relative overflow-hidden backdrop-blur-md">
          {/* Subtle glowing background pulse */}
          <div className="absolute inset-0 bg-gradient-to-tr from-indigo-500/20 via-purple-500/20 to-pink-500/20 animate-pulse" />

          {/* SVG Biometric A-Shield Icon */}
          <svg
            className="w-3/5 h-3/5 text-white relative z-10 drop-shadow-[0_0_8px_rgba(129,140,248,0.8)]"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            {/* Hexagon Outer Shield */}
            <path d="M12 2L20.5 7V17L12 22L3.5 17V7L12 2Z" className="stroke-indigo-400" strokeWidth="1.8" />
            {/* Pulse Check & A-letter Core */}
            <path d="M8.5 13.5L11 16L15.5 9" className="stroke-emerald-400" strokeWidth="2.5" />
          </svg>
        </div>
      </div>

      {!iconOnly && (
        <span className={`font-outfit font-extrabold tracking-tight ${textSize} text-theme-primary flex items-center`}>
          Attend<span className="bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 bg-clip-text text-transparent ml-0.5">OS</span>
          <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 ml-1 inline-block animate-ping" />
        </span>
      )}
    </div>
  );
}
