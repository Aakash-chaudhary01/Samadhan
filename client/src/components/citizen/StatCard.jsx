import React from 'react';
import { ArrowRight } from 'lucide-react';

/**
 * Colored top-row stat card (teal #0B4F6C, amber #F4B655, navy #23284A).
 */
export default function StatCard({
  title,
  count,
  updatedLabel,
  icon: Icon,
  variant = 'teal',
  loading = false,
  onClick,
}) {
  const styles = {
    teal: {
      card: 'bg-[#0B4F6C] text-white',
      iconBg: 'bg-white/95 text-[#0B4F6C]',
      subText: 'text-teal-100/85',
    },
    amber: {
      card: 'bg-[#F4B655] text-[#23284A]',
      iconBg: 'bg-white/95 text-[#23284A]',
      subText: 'text-[#23284A]/80',
    },
    navy: {
      card: 'bg-[#23284A] text-white',
      iconBg: 'bg-white/95 text-[#23284A]',
      subText: 'text-slate-300/85',
    },
  }[variant] || {
    card: 'bg-[#0B4F6C] text-white',
    iconBg: 'bg-white/95 text-[#0B4F6C]',
    subText: 'text-teal-100/85',
  };

  return (
    <div
      onClick={onClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === 'Enter' && onClick && onClick()}
      aria-label={`${title}: ${count}. Click to filter complaints.`}
      className={`${styles.card} rounded-[18px] p-5 shadow-sm flex flex-col justify-between min-h-[126px] cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-[#23284A]`}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className={`text-xs font-semibold ${styles.subText}`}>{title}</p>
          <p className="text-2xl font-black mt-1 tracking-tight">
            {loading ? '—' : count}
          </p>
        </div>
        {Icon && (
          <div className={`w-9 h-9 rounded-full ${styles.iconBg} flex items-center justify-center shadow-sm shrink-0`}>
            <Icon className="w-4 h-4" />
          </div>
        )}
      </div>

      <div className="flex items-center justify-between mt-4 pt-1">
        <span className={`text-[11px] font-medium ${styles.subText}`}>{updatedLabel}</span>
        <span className="p-1 rounded-full bg-black/10">
          <ArrowRight className="w-3.5 h-3.5" />
        </span>
      </div>
    </div>
  );
}
