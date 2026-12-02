import React, { useState, useMemo } from 'react';
import {
  LayoutGrid,
  FileText,
  PlusCircle,
  Bell,
  User,
  Settings,
  LogOut,
  ChevronLeft,
  ChevronRight,
  X,
} from 'lucide-react';

/**
 * Left dark-navy sidebar matching the reference dashboard:
 * - Top teal profile card with avatar ring, name, email
 * - Navigation items with white active pill
 * - Interactive mini calendar widget marking dates with complaints
 */
export default function CitizenSidebar({
  user,
  activeTab,
  onSelectTab,
  onNewComplaint,
  onLogout,
  unreadNotifications = 0,
  complaints = [],
  selectedDate,
  onSelectDate,
  mobileOpen = false,
  onCloseMobile,
}) {
  const today = useMemo(() => new Date(), []);
  const [calendarDate, setCalendarDate] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));

  // Build set of YYYY-MM-DD strings that have at least one complaint
  const complaintDates = useMemo(() => {
    const map = new Map();
    complaints.forEach((c) => {
      if (!c.createdAt) return;
      const d = new Date(c.createdAt);
      if (Number.isNaN(d.getTime())) return;
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      map.set(key, (map.get(key) || 0) + 1);
    });
    return map;
  }, [complaints]);

  const year = calendarDate.getFullYear();
  const month = calendarDate.getMonth();
  const firstDayOfMonth = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const monthLabel = calendarDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  const headerDateLabel = (selectedDate ? new Date(`${selectedDate}T00:00:00`) : today).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutGrid },
    { id: 'complaints', label: 'My Complaints', icon: FileText },
    { id: 'report', label: 'Report Issue', icon: PlusCircle, isAction: true },
    { id: 'notifications', label: 'Notifications', icon: Bell, badge: unreadNotifications },
    { id: 'profile', label: 'Profile', icon: User },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const handleNavClick = (item) => {
    if (item.isAction) {
      onNewComplaint && onNewComplaint();
    } else {
      onSelectTab(item.id);
    }
    if (onCloseMobile) onCloseMobile();
  };

  const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

  return (
    <aside
      className={`w-[260px] shrink-0 bg-[#1E243B] text-white rounded-[26px] flex flex-col justify-between overflow-hidden shadow-xl transition-transform duration-300 ${
        mobileOpen
          ? 'fixed inset-y-4 left-4 z-50 translate-x-0'
          : 'hidden lg:flex'
      }`}
    >
      <div>
        {/* Top Teal Profile Card */}
        <div className="bg-[#125263] px-5 pt-7 pb-6 text-center relative">
          {mobileOpen && (
            <button
              onClick={onCloseMobile}
              className="lg:hidden absolute top-3 right-3 p-1.5 rounded-full bg-white/10 text-white hover:bg-white/20"
              aria-label="Close sidebar"
            >
              <X className="w-4 h-4" />
            </button>
          )}

          <div className="w-16 h-16 mx-auto rounded-full p-1 bg-gradient-to-tr from-amber-300 via-teal-200 to-white shadow-lg">
            <div className="w-full h-full rounded-full bg-[#1E243B] flex items-center justify-center text-xl font-black text-white">
              {user?.name?.charAt(0)?.toUpperCase() || 'C'}
            </div>
          </div>

          <h2 className="mt-3 text-sm font-bold text-white tracking-wide truncate">
            {user?.name || 'Citizen User'}
          </h2>
          <p className="text-[11px] text-teal-100/80 truncate mt-0.5">
            {user?.email || 'citizen@samadhan.in'}
          </p>
        </div>

        {/* Navigation Links */}
        <nav className="py-5 pl-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleNavClick(item)}
                className={`w-full flex items-center justify-between pl-4 pr-5 py-2.5 text-xs font-semibold transition-all ${
                  isActive
                    ? 'bg-[#E9EFF5] text-[#1E243B] rounded-l-full shadow-sm'
                    : 'text-slate-300 hover:text-white hover:bg-white/5 rounded-l-full'
                }`}
              >
                <span className="flex items-center space-x-3">
                  <Icon className={`w-4 h-4 ${isActive ? 'text-[#125263]' : 'text-amber-400/90'}`} />
                  <span>{item.label}</span>
                </span>
                {item.badge > 0 && (
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                      isActive ? 'bg-[#125263] text-white' : 'bg-[#F7B84B] text-[#1E243B]'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}

          <button
            onClick={onLogout}
            className="w-full flex items-center space-x-3 pl-4 pr-5 py-2.5 text-xs font-semibold text-rose-300 hover:text-rose-200 hover:bg-white/5 rounded-l-full transition-all mt-1"
          >
            <LogOut className="w-4 h-4" />
            <span>Logout</span>
          </button>
        </nav>
      </div>

      {/* Bottom Mini Calendar Widget */}
      <div className="p-4 pt-0">
        <div className="bg-white text-slate-800 rounded-2xl p-3.5 shadow-md">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <span className="text-sm font-bold text-[#1E243B]">{headerDateLabel}</span>
            {selectedDate ? (
              <button
                onClick={() => onSelectDate(null)}
                className="text-[10px] font-semibold text-[#125263] hover:underline"
                title="Clear date filter"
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
                onClick={() => setCalendarDate(new Date(year, month - 1, 1))}
                className="p-1 rounded-md hover:bg-slate-100 text-slate-500"
                aria-label="Previous month"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setCalendarDate(new Date(year, month + 1, 1))}
                className="p-1 rounded-md hover:bg-slate-100 text-slate-500"
                aria-label="Next month"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Weekday Headers */}
          <div className="grid grid-cols-7 text-center text-[10px] font-bold text-slate-400 mb-1">
            {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, idx) => (
              <span key={idx}>{d}</span>
            ))}
          </div>

          {/* Days Grid */}
          <div className="grid grid-cols-7 gap-y-1 text-center text-[11px]">
            {Array.from({ length: firstDayOfMonth }).map((_, idx) => (
              <span key={`empty-${idx}`} />
            ))}
            {Array.from({ length: daysInMonth }).map((_, idx) => {
              const day = idx + 1;
              const dateKey = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
              const isToday = dateKey === todayKey;
              const isSelected = dateKey === selectedDate;
              const hasComplaint = complaintDates.has(dateKey);

              return (
                <button
                  key={dateKey}
                  type="button"
                  onClick={() => onSelectDate(isSelected ? null : dateKey)}
                  className={`relative mx-auto w-6 h-6 rounded-full flex items-center justify-center font-medium transition-colors ${
                    isSelected
                      ? 'bg-[#125263] text-white font-bold'
                      : isToday
                      ? 'bg-[#6D4AFF] text-white font-bold'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                  title={hasComplaint ? `${complaintDates.get(dateKey)} complaint(s) on ${dateKey}` : dateKey}
                >
                  {day}
                  {hasComplaint && (
                    <span
                      className={`absolute -bottom-0.5 w-1 h-1 rounded-full ${
                        isSelected || isToday ? 'bg-amber-300' : 'bg-[#125263]'
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </aside>
  );
}
