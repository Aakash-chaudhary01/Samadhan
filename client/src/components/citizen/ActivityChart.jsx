import React, { useMemo } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';

const RESOLVED_STATUSES = ['resolved', 'verified', 'closed'];

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload || payload.length === 0) return null;
  const reported = payload.find((p) => p.dataKey === 'reported')?.value ?? 0;
  const resolved = payload.find((p) => p.dataKey === 'resolved')?.value ?? 0;

  return (
    <div className="bg-[#23284A] text-white rounded-xl px-3.5 py-2 shadow-xl text-[11px] leading-tight">
      <p className="font-bold text-slate-200 mb-1">{label}</p>
      <p className="font-semibold text-white">Reported: {reported}</p>
      <p className="font-semibold text-[#F4B655]">Resolved: {resolved}</p>
    </div>
  );
}

/**
 * Monthly Activity dual-line chart (Jan-Dec) for Reported vs Resolved complaints.
 */
export default function ActivityChart({ complaints = [] }) {
  const data = useMemo(() => {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const currentYear = new Date().getFullYear();
    const buckets = months.map((month) => ({ month, reported: 0, resolved: 0 }));

    complaints.forEach((c) => {
      const d = new Date(c.createdAt);
      if (Number.isNaN(d.getTime()) || d.getFullYear() !== currentYear) return;
      const idx = d.getMonth();
      buckets[idx].reported += 1;
      if (RESOLVED_STATUSES.includes(c.status)) {
        buckets[idx].resolved += 1;
      }
    });
    return buckets;
  }, [complaints]);

  return (
    <div className="bg-white rounded-[18px] p-5 shadow-sm border border-slate-200/70 flex flex-col justify-between h-full">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-bold text-[#23284A]">Monthly Activity</h3>
        <div className="flex items-center space-x-4 text-[11px] font-semibold">
          <span className="flex items-center space-x-1.5 text-[#23284A]">
            <span className="w-2.5 h-2.5 rounded-full bg-[#23284A]" />
            <span>Reported</span>
          </span>
          <span className="flex items-center space-x-1.5 text-amber-600">
            <span className="w-2.5 h-2.5 rounded-full bg-[#E5C17B]" />
            <span>Resolved</span>
          </span>
        </div>
      </div>

      <div className="w-full h-44">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
            <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="#f1f5f9" />
            <XAxis
              dataKey="month"
              axisLine={false}
              tickLine={false}
              tick={{ fill: '#64748b', fontSize: 11, fontWeight: 500 }}
              dy={6}
            />
            <Tooltip content={<CustomTooltip />} cursor={{ stroke: '#cbd5e1', strokeWidth: 1 }} />
            <Line
              type="monotone"
              dataKey="reported"
              stroke="#23284A"
              strokeWidth={2.5}
              dot={false}
              activeDot={{ r: 5, fill: '#23284A', stroke: '#fff', strokeWidth: 2 }}
            />
            <Line
              type="monotone"
              dataKey="resolved"
              stroke="#E5C17B"
              strokeWidth={2.5}
              dot={false}
              activeDot={{ r: 5, fill: '#F4B655', stroke: '#fff', strokeWidth: 2 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
