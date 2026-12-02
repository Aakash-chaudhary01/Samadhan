import React from 'react';
import {
  LayoutGrid,
  FileText,
  PlusCircle,
  Bell,
  User,
  Settings,
  LogOut,
} from 'lucide-react';
import ProfileCard from './ProfileCard';
import MiniCalendar from './MiniCalendar';

/**
 * Dark navy Citizen Dashboard Sidebar:
 * - Desktop: full 260px sidebar
 * - Tablet (md): collapses to 76px icon rail
 * - Mobile (<md): slide-over drawer
 */
export default function Sidebar({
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

  return (
    <aside
      aria-label="Citizen Navigation"
      className={`bg-[#23284A] text-white rounded-[24px] flex flex-col justify-between overflow-hidden shadow-xl transition-transform duration-300 ${
        mobileOpen
          ? 'fixed inset-y-4 left-4 z-50 w-[260px] translate-x-0'
          : 'hidden md:flex md:w-[76px] lg:w-[260px] shrink-0'
      }`}
    >
      <div>
        <ProfileCard user={user} mobileOpen={mobileOpen} onCloseMobile={onCloseMobile} />

        <nav className="py-5 pl-3 lg:pl-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item)}
                title={item.label}
                aria-label={item.label}
                aria-current={isActive ? 'page' : undefined}
                className={`w-full flex items-center justify-between pl-3.5 lg:pl-4 pr-3 lg:pr-5 py-2.5 text-xs font-semibold transition-all focus:outline-none focus:ring-2 focus:ring-[#F4B655] ${
                  isActive
                    ? 'bg-[#D8DFE6] text-[#23284A] rounded-l-full shadow-sm'
                    : 'text-slate-300 hover:text-white hover:bg-white/5 rounded-l-full'
                }`}
              >
                <span className="flex items-center space-x-3">
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? 'text-[#0B4F6C]' : item.isAction ? 'text-[#e11d48]' : 'text-[#F4B655]'
                    }`}
                  />
                  <span className="md:hidden lg:inline">{item.label}</span>
                </span>
                {item.badge > 0 && (
                  <span
                    className={`md:hidden lg:inline-flex px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                      isActive ? 'bg-[#0B4F6C] text-white' : 'bg-[#F4B655] text-[#23284A]'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}

          <button
            type="button"
            onClick={onLogout}
            title="Logout"
            aria-label="Logout"
            className="w-full flex items-center space-x-3 pl-3.5 lg:pl-4 pr-3 lg:pr-5 py-2.5 text-xs font-semibold text-rose-300 hover:text-rose-200 hover:bg-white/5 rounded-l-full transition-all mt-1 focus:outline-none focus:ring-2 focus:ring-rose-400"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span className="md:hidden lg:inline">Logout</span>
          </button>
        </nav>
      </div>

      <div className="p-4 pt-0 md:hidden lg:block">
        <MiniCalendar
          complaints={complaints}
          selectedDate={selectedDate}
          onSelectDate={onSelectDate}
        />
      </div>
    </aside>
  );
}
