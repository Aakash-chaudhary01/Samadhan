import React, { useState, useMemo } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

/**
 * Interactive mini calendar widget:
 * - Current/selected date header
 * - Month navigation
 * - Today highlighted
 * - Dates with complaints marked with a dot
 * - Clicking a date filters complaints
 */
export default function MiniCalendar({ complaints = [], selectedDate, onSelectDate }) {
  const today = useMemo(() => new Date(), []);
  const [calendarDate, setCalendarDate] = useState(
    () => new Date(today.getFullYear(), today.getMonth(), 1)
  );

  const complaintDates = useMemo(() => {
    const map = new Map();
    complaints.forEach((c) => {
      if (!c.createdAt) return;
      const d = new Date(c.createdAt);
      if (Number.isNaN(d.getTime())) return;
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
        d.getDate()
      ).padStart(2, '0')}`;
      map.set(key, (map.get(key) || 0) + 1);
    });
    return map;
  }, [complaints]);

  const year = calendarDate.getFullYear();
  const month = calendarDate.getMonth();
  const firstDayOfMonth = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const monthLabel = calendarDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  const headerDateLabel = (selectedDate ? new Date(`${selectedDate}T00:00:00`) : today).toLocaleDateString(
    'en-US',
    { weekday: 'short', month: 'short', day: 'numeric' }
  );

  const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(
    today.getDate()
  ).padStart(2, '0')}`;

  return (
    <div className="bg-white text-slate-800 rounded-2xl p-3.5 shadow-md">
      <div className="flex items-center justify-between pb-2 border-b border-slate-100">
        <span className="text-sm font-bold text-[#23284A]">{headerDateLabel}</span>
        {selectedDate ? (
          <button
            type="button"
            onClick={() => onSelectDate(null)}
            className="text-[10px] font-bold text-[#0B4F6C] hover:underline focus:outline-none focus:ring-2 focus:ring-[#0B4F6C] rounded"
          >
            Clear
          </button>
        ) : (
          <span className="text-[10px] font-medium text-slate-400">Filter</span>
        )}
      </div>

      <div className="flex items-center justify-between my-2.5">
        <span className="text-[11px] font-semibold text-slate-600">{monthLabel}</span>
        <div className="flex items-center space-x-1">
          <button
            type="button"
            onClick={() => setCalendarDate(new Date(year, month - 1, 1))}
            aria-label="Previous month"
            className="p-1 rounded-md hover:bg-slate-100 text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#0B4F6C]"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setCalendarDate(new Date(year, month + 1, 1))}
            aria-label="Next month"
            className="p-1 rounded-md hover:bg-slate-100 text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#0B4F6C]"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 text-center text-[10px] font-bold text-slate-400 mb-1">
        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, idx) => (
          <span key={idx}>{d}</span>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-y-1 text-center text-[11px]">
        {Array.from({ length: firstDayOfMonth }).map((_, idx) => (
          <span key={`empty-${idx}`} />
        ))}
        {Array.from({ length: daysInMonth }).map((_, idx) => {
          const day = idx + 1;
          const dateKey = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
          const isToday = dateKey === todayKey;
          const isSelected = dateKey === selectedDate;
          const count = complaintDates.get(dateKey) || 0;

          return (
            <button
              key={dateKey}
              type="button"
              onClick={() => onSelectDate(isSelected ? null : dateKey)}
              aria-label={`Filter complaints for ${dateKey}`}
              aria-pressed={isSelected}
              className={`relative mx-auto w-6 h-6 rounded-full flex items-center justify-center font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-[#0B4F6C] ${
                isSelected
                  ? 'bg-[#0B4F6C] text-white font-bold'
                  : isToday
                  ? 'bg-[#6D4AFF] text-white font-bold'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
              title={count > 0 ? `${count} complaint(s) on ${dateKey}` : dateKey}
            >
              {day}
              {count > 0 && (
                <span
                  className={`absolute -bottom-0.5 w-1 h-1 rounded-full ${
                    isSelected || isToday ? 'bg-[#F4B655]' : 'bg-[#0B4F6C]'
                  }`}
                />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
