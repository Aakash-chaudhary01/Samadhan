import React, { useMemo } from 'react';
import { Trash2, Construction, Droplets, Lightbulb, Waves, LayoutGrid } from 'lucide-react';

const CATEGORY_BUCKETS = [
  {
    key: 'Garbage',
    matches: ['Garbage & Waste Disposal', 'Public Sanitation & Toilets'],
    icon: Trash2,
    iconBg: 'bg-amber-50 text-amber-600',
    barColor: 'bg-[#F4B655]',
  },
  {
    key: 'Road/Potholes',
    matches: ['Potholes & Road Damage'],
    icon: Construction,
    iconBg: 'bg-emerald-50 text-emerald-600',
    barColor: 'bg-[#0B4F6C]',
  },
  {
    key: 'Water',
    matches: ['Water Supply & Leakage'],
    icon: Droplets,
    iconBg: 'bg-sky-50 text-sky-600',
    barColor: 'bg-[#23284A]',
  },
  {
    key: 'Streetlight',
    matches: ['Streetlight & Electrical'],
    icon: Lightbulb,
    iconBg: 'bg-indigo-50 text-indigo-600',
    barColor: 'bg-[#F4B655]',
  },
  {
    key: 'Drainage',
    matches: ['Drainage & Sewage Overflow'],
    icon: Waves,
    iconBg: 'bg-cyan-50 text-cyan-600',
    barColor: 'bg-[#23284A]',
  },
  {
    key: 'Others',
    matches: ['Illegal Construction & Encroachment', 'Stray Animals & Pest Control', 'Other Civic Issues'],
    icon: LayoutGrid,
    iconBg: 'bg-rose-50 text-rose-600',
    barColor: 'bg-[#0B4F6C]',
  },
];

/**
 * Horizontal category breakdown bars with icons in colored squares and percentages.
 */
export default function CategoryBars({ complaints = [], loading = false }) {
  const categoryStats = useMemo(() => {
    const total = complaints.length || 1;
    return CATEGORY_BUCKETS.map((bucket) => {
      const count = complaints.filter((c) => bucket.matches.includes(c.category)).length;
      const percent = complaints.length === 0 ? 0 : Math.round((count / total) * 100);
      return { ...bucket, count, percent };
    });
  }, [complaints]);

  return (
    <div className="bg-white rounded-[18px] p-5 shadow-sm border border-slate-200/70">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-bold text-[#23284A]">Complaints by Category</h3>
        <span className="text-[11px] font-semibold text-slate-400">{complaints.length} Total</span>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-8 rounded-lg bg-slate-100 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="space-y-3.5">
          {categoryStats.map((cat) => {
            const Icon = cat.icon;
            return (
              <div key={cat.key} className="flex items-center gap-3">
                <div className={`w-8 h-8 rounded-lg ${cat.iconBg} flex items-center justify-center shrink-0`}>
                  <Icon className="w-4 h-4" />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full ${cat.barColor} rounded-full transition-all duration-500 ease-out`}
                      style={{ width: `${cat.percent}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between mt-1">
                    <span className="text-[11px] font-semibold text-slate-600">{cat.key}</span>
                    <span className="text-[10px] text-slate-400">{cat.count}</span>
                  </div>
                </div>

                <span className="text-xs font-bold text-[#23284A] w-9 text-right shrink-0">
                  {cat.percent}%
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
