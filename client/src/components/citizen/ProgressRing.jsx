import React from 'react';

/**
 * Animated circular SVG progress ring (Pending 25% / In Progress 60% / Resolved 100%).
 */
export default function ProgressRing({ percent = 25, color = '#0B4F6C' }) {
  const radius = 16;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (percent / 100) * circumference;

  return (
    <div className="relative w-10 h-10 shrink-0 flex items-center justify-center" aria-label={`${percent}% progress`}>
      <svg className="w-10 h-10 -rotate-90" viewBox="0 0 40 40">
        <circle cx="20" cy="20" r={radius} fill="none" stroke="#e2e8f0" strokeWidth="3" />
        <circle
          cx="20"
          cy="20"
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-all duration-500 ease-out"
        />
      </svg>
      <span className="absolute text-[9px] font-extrabold text-[#23284A]">{percent}%</span>
    </div>
  );
}
