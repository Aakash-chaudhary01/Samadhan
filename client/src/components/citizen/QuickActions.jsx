import React from 'react';
import { PlusCircle, Search, PhoneCall, HelpCircle } from 'lucide-react';

/**
 * Bottom-right Quick Actions card matching the reference list styling.
 */
export default function QuickActions({ onNewComplaint, onOpenTrack, onOpenOffice, onOpenChat }) {
  const actions = [
    {
      label: 'Report New Issue',
      sub: 'Scan & geo-tag civic problem',
      icon: PlusCircle,
      iconBg: 'bg-[#e11d48] text-white',
      onClick: onNewComplaint,
    },
    {
      label: 'Track Complaint',
      sub: 'Lookup by SAM tracking ID',
      icon: Search,
      iconBg: 'bg-[#0B4F6C] text-white',
      onClick: onOpenTrack,
    },
    {
      label: 'Contact Municipal Office',
      sub: 'Helpline & ward desk',
      icon: PhoneCall,
      iconBg: 'bg-emerald-500 text-white',
      onClick: onOpenOffice,
    },
    {
      label: 'Help',
      sub: 'Bilingual AI guidance & FAQs',
      icon: HelpCircle,
      iconBg: 'bg-[#F4B655] text-[#23284A]',
      onClick: onOpenChat,
    },
  ];

  return (
    <div className="bg-white rounded-[18px] p-5 shadow-sm border border-slate-200/70 flex flex-col justify-between h-full">
      <h3 className="text-sm font-bold text-[#23284A] mb-2">Quick Actions</h3>

      <div className="divide-y divide-slate-100">
        {actions.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.label}
              type="button"
              onClick={item.onClick}
              className="w-full py-2.5 flex items-center space-x-3 text-left hover:bg-slate-50 rounded-xl px-2 transition-colors focus:outline-none focus:ring-2 focus:ring-[#0B4F6C]"
            >
              <div className={`w-8 h-8 rounded-lg ${item.iconBg} flex items-center justify-center shrink-0`}>
                <Icon className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-[#23284A]">{item.label}</p>
                <p className="text-[10px] text-slate-400">{item.sub}</p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
