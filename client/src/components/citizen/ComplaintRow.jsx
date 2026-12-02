import React from 'react';
import ProgressRing from './ProgressRing';

const RESOLVED_STATUSES = ['resolved', 'verified', 'closed'];
const IN_PROGRESS_STATUSES = ['assigned', 'in_progress'];

function getProgressInfo(status) {
  if (RESOLVED_STATUSES.includes(status)) {
    return { percent: 100, color: '#10b981' };
  }
  if (IN_PROGRESS_STATUSES.includes(status)) {
    return { percent: 60, color: '#F4B655' };
  }
  if (status === 'rejected') {
    return { percent: 100, color: '#e11d48' };
  }
  return { percent: 25, color: '#0B4F6C' };
}

function getDaysLeftLabel(complaint) {
  if (RESOLVED_STATUSES.includes(complaint.status)) return 'Resolved';
  if (complaint.status === 'rejected') return 'Closed';
  const created = new Date(complaint.createdAt);
  if (Number.isNaN(created.getTime())) return '5 Days Left';
  const slaDays = 7;
  const elapsed = Math.floor((Date.now() - created.getTime()) / (1000 * 60 * 60 * 24));
  const left = Math.max(1, slaDays - elapsed);
  return `${left} ${left === 1 ? 'Day' : 'Days'} Left`;
}

/**
 * Single complaint row inside "My Recent Complaints".
 */
export default function ComplaintRow({ complaint, onClick }) {
  const progress = getProgressInfo(complaint.status);
  const daysTag = getDaysLeftLabel(complaint);
  const formattedDate = complaint.createdAt
    ? new Date(complaint.createdAt).toLocaleDateString('en-US', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : '';

  return (
    <div
      onClick={() => onClick && onClick(complaint)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === 'Enter' && onClick && onClick(complaint)}
      className="cursor-pointer rounded-xl border border-slate-100 hover:border-slate-300 bg-slate-50/60 hover:bg-slate-50 px-4 py-3 flex items-center justify-between gap-3 transition-all focus:outline-none focus:ring-2 focus:ring-[#0B4F6C]"
    >
      <div className="flex items-center space-x-3.5 min-w-0">
        <ProgressRing percent={progress.percent} color={progress.color} />
        <div className="min-w-0">
          <h4 className="text-xs font-bold text-[#23284A] truncate">{complaint.title}</h4>
          <p className="text-[11px] text-slate-500 truncate mt-0.5">
            {complaint.category} • {formattedDate}
          </p>
        </div>
      </div>

      <div className="flex items-center space-x-2 shrink-0">
        <span
          className={`hidden sm:inline-block px-2 py-0.5 rounded-full text-[10px] font-bold capitalize ${
            RESOLVED_STATUSES.includes(complaint.status)
              ? 'bg-emerald-50 text-emerald-700'
              : IN_PROGRESS_STATUSES.includes(complaint.status)
              ? 'bg-amber-50 text-amber-700'
              : complaint.status === 'rejected'
              ? 'bg-rose-50 text-rose-700'
              : 'bg-slate-200/80 text-[#23284A]'
          }`}
        >
          {(complaint.status || 'submitted').replace('_', ' ')}
        </span>
        <span className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-[10px] font-bold text-slate-600">
          {daysTag}
        </span>
      </div>
    </div>
  );
}
