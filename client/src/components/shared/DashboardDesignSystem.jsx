import React, { useState } from 'react';
import {
  Search,
  Bell,
  Menu,
  X,
  Settings,
  HelpCircle,
  LogOut,
  MapPin,
  Clock,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';

export function StatusBadge({ status }) {
  const normalized = (status || 'submitted').toLowerCase();
  let style = 'bg-[#FEF6E6] text-[#B87A14] border-[#F4B655]/40';
  let label = normalized.replace('_', ' ');

  if (['resolved', 'verified', 'closed'].includes(normalized)) {
    style = 'bg-[#EAF8F0] text-[#1C8547] border-[#22A559]/30';
  } else if (['in_progress', 'assigned'].includes(normalized)) {
    style = 'bg-[#EBF2FF] text-[#0B4FD8] border-[#0B4FD8]/25';
  } else if (['rejected', 'escalated'].includes(normalized)) {
    style = 'bg-[#FDECEC] text-[#C83237] border-[#E5484D]/30';
  }

  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold capitalize border ${style}`}>
      {label}
    </span>
  );
}

export function StatCard({ title, value, icon: Icon, trendPercent, trendLabel = 'From last month', invertTrendColor = false, onClick }) {
  const numTrend = typeof trendPercent === 'number' ? trendPercent : 0;
  const isPositive = numTrend >= 0;
  // For Pending, a decrease is good (green) and an increase is bad (red)
  const isGood = invertTrendColor ? numTrend <= 0 : numTrend >= 0;
  const trendColor = isGood ? 'text-[#22A559]' : 'text-[#E5484D]';
  const formattedTrend = `${isPositive ? '+' : ''}${numTrend.toFixed(1)}%`;

  return (
    <div
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={onClick ? (e) => e.key === 'Enter' && onClick() : undefined}
      className={`bg-white rounded-[18px] border border-[#E6EBF2] p-5 shadow-[0_2px_12px_rgba(27,36,55,0.04)] transition-all duration-200 ${
        onClick ? 'cursor-pointer hover:-translate-y-0.5 hover:shadow-[0_6px_20px_rgba(27,36,55,0.07)] focus:outline-none focus:ring-2 focus:ring-[#0B4FD8]' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-[#7A869A]">{title}</p>
          <p className="text-3xl font-bold text-[#1B2437] mt-1.5 tracking-tight">
            {String(value).padStart(2, '0')}
          </p>
        </div>
        {Icon && (
          <div className="w-9 h-9 rounded-full bg-[#F4F7FB] border border-[#E6EBF2] flex items-center justify-center text-[#1B2437] shrink-0">
            <Icon className="w-4 h-4" />
          </div>
        )}
      </div>

      <div className="flex items-center justify-between mt-4 pt-2 text-[11px]">
        <span className="text-[#7A869A]">{trendLabel}</span>
        <span className={`font-bold ${trendColor}`}>{formattedTrend}</span>
      </div>
    </div>
  );
}

export function AlertCard({ title, subtitle, description, timeAgo, actionLabel, onAction, variant = 'danger', icon: Icon = AlertCircle }) {
  const iconColors =
    variant === 'success'
      ? 'bg-[#EAF8F0] text-[#22A559]'
      : variant === 'warning'
      ? 'bg-[#FEF6E6] text-[#D4911E]'
      : variant === 'info'
      ? 'bg-[#EBF2FF] text-[#0B4FD8]'
      : 'bg-[#FDECEC] text-[#E5484D]';

  return (
    <div className="rounded-[16px] border border-[#E6EBF2] bg-[#FAFBFD] p-4 space-y-2.5 hover:border-[#CFD8E5] transition-colors">
      <div className="flex items-start space-x-3">
        <div className={`w-8 h-8 rounded-full ${iconColors} flex items-center justify-center shrink-0 mt-0.5`}>
          <Icon className="w-4 h-4" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold text-[#1B2437] truncate">{title}</p>
          {subtitle && <p className="text-[11px] text-[#7A869A] truncate">{subtitle}</p>}
        </div>
      </div>

      {description && (
        <p className="text-[11px] text-[#526077] leading-relaxed line-clamp-2">{description}</p>
      )}

      <div className="flex items-center justify-between pt-1">
        <span className="flex items-center space-x-1 text-[10px] text-[#7A869A]">
          <Clock className="w-3 h-3" />
          <span>{timeAgo}</span>
        </span>
        {actionLabel && onAction && (
          <button
            type="button"
            onClick={onAction}
            className="px-2.5 py-1 rounded-lg bg-white border border-[#E6EBF2] hover:border-[#0B4FD8] hover:text-[#0B4FD8] text-[11px] font-semibold text-[#1B2437] transition-colors focus:outline-none focus:ring-2 focus:ring-[#0B4FD8]"
          >
            {actionLabel}
          </button>
        )}
      </div>
    </div>
  );
}

export function ActivityCard({ title, subtitle, status, description, location, dateText, beforePhoto, afterPhoto, icon: Icon, onClick }) {
  return (
    <div
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={onClick ? (e) => e.key === 'Enter' && onClick() : undefined}
      className={`rounded-[16px] border border-[#E6EBF2] bg-white p-4 flex flex-col justify-between gap-3 transition-all ${
        onClick ? 'cursor-pointer hover:border-[#0B4FD8]/40 hover:shadow-sm focus:outline-none focus:ring-2 focus:ring-[#0B4FD8]' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center space-x-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-[#F4F7FB] border border-[#E6EBF2] flex items-center justify-center text-[#0B4FD8] shrink-0">
            {Icon ? <Icon className="w-4 h-4" /> : <MapPin className="w-4 h-4" />}
          </div>
          <div className="min-w-0">
            <h4 className="text-xs font-bold text-[#1B2437] truncate">{title}</h4>
            <p className="text-[11px] text-[#7A869A] truncate">{subtitle}</p>
          </div>
        </div>
        <StatusBadge status={status} />
      </div>

      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0 flex-1 space-y-1">
          {description && (
            <p className="text-[11px] text-[#526077] line-clamp-2 leading-relaxed">{description}</p>
          )}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-[#7A869A]">
            {location && (
              <span className="flex items-center space-x-1 truncate">
                <MapPin className="w-3 h-3 text-[#0B4FD8] shrink-0" />
                <span className="truncate">{location}</span>
              </span>
            )}
            {dateText && (
              <span className="flex items-center space-x-1 shrink-0">
                <Clock className="w-3 h-3 shrink-0" />
                <span>{dateText}</span>
              </span>
            )}
          </div>
        </div>

        {(beforePhoto || afterPhoto) && (
          <div className="flex items-center space-x-1.5 shrink-0">
            {beforePhoto && (
              <img
                src={beforePhoto}
                alt="Reported issue"
                className="w-11 h-11 rounded-lg object-cover border border-[#E6EBF2]"
              />
            )}
            {afterPhoto && (
              <img
                src={afterPhoto}
                alt="Resolution proof"
                className="w-11 h-11 rounded-lg object-cover border border-[#22A559]/40"
              />
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export function PaginationDots({ total, activeIndex, onChange }) {
  if (total <= 1) return null;
  return (
    <div className="flex items-center justify-center space-x-1.5 pt-2">
      {Array.from({ length: total }).map((_, idx) => (
        <button
          key={idx}
          type="button"
          onClick={() => onChange(idx)}
          aria-label={`Page ${idx + 1}`}
          className={`h-1.5 rounded-full transition-all ${
            idx === activeIndex ? 'w-5 bg-[#0B4FD8]' : 'w-1.5 bg-[#CBD5E1] hover:bg-[#94A3B8]'
          }`}
        />
      ))}
    </div>
  );
}

export function EmptyState({ title, description, actionLabel, onAction }) {
  return (
    <div className="rounded-[18px] border border-dashed border-[#CBD5E1] bg-white p-10 text-center">
      <p className="text-sm font-bold text-[#1B2437]">{title}</p>
      {description && <p className="text-xs text-[#7A869A] mt-1 mb-4">{description}</p>}
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="px-4 py-2 rounded-xl bg-[#0B4FD8] hover:bg-[#0B3FA8] text-white text-xs font-semibold transition-colors"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

export function Skeleton({ className = 'h-24 w-full' }) {
  return <div className={`rounded-[16px] bg-slate-200/70 animate-pulse ${className}`} />;
}

export function ErrorState({ message = 'Unable to load dashboard data.', onRetry }) {
  return (
    <div className="rounded-[18px] border border-[#E5484D]/30 bg-[#FDECEC] p-6 text-center">
      <AlertCircle className="w-6 h-6 text-[#E5484D] mx-auto mb-2" />
      <p className="text-xs font-semibold text-[#1B2437] mb-3">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-white border border-[#E6EBF2] text-xs font-semibold text-[#1B2437] hover:border-[#0B4FD8]"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Retry</span>
        </button>
      )}
    </div>
  );
}

export function Sidebar({
  menuItems = [],
  groupTitle = 'Group',
  groupItems = [],
  activeId,
  onSelect,
  ctaCard,
  onSettings,
  onHelp,
  onLogout,
  mobileOpen,
  onCloseMobile,
}) {
  const renderItems = (items) =>
    items.map((item) => {
      const Icon = item.icon;
      const isActive = activeId === item.id;
      return (
        <button
          key={item.id}
          type="button"
          onClick={() => {
            if (item.onClick) item.onClick();
            else onSelect(item.id);
            if (onCloseMobile) onCloseMobile();
          }}
          title={item.label}
          className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-[#0B4FD8] ${
            isActive
              ? 'bg-[#EBF2FF] text-[#0B4FD8]'
              : 'text-[#526077] hover:bg-[#F4F7FB] hover:text-[#1B2437]'
          }`}
        >
          <span className="flex items-center space-x-2.5 min-w-0">
            {Icon && <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#0B4FD8]' : 'text-[#7A869A]'}`} />}
            <span className="md:hidden lg:inline truncate">{item.label}</span>
          </span>
          {item.badge > 0 && (
            <span className="md:hidden lg:inline-flex px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-[#E5484D] text-white">
              {item.badge}
            </span>
          )}
        </button>
      );
    });

  return (
    <aside
      aria-label="Dashboard Navigation"
      className={`bg-white border-r border-[#E6EBF2] flex flex-col justify-between transition-transform duration-300 ${
        mobileOpen
          ? 'fixed inset-y-0 left-0 z-50 w-64 translate-x-0 shadow-2xl'
          : 'hidden md:flex md:w-[76px] lg:w-[240px] shrink-0'
      }`}
    >
      <div className="p-4 space-y-5 overflow-y-auto">
        {/* Brand */}
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center space-x-2.5">
            <img src="/images/samadhan-logo.png" alt="SAMADHAN" className="w-8 h-8 object-contain shrink-0" />
            <span className="md:hidden lg:inline font-extrabold text-sm tracking-wide text-[#1B2437]">
              SAMADHAN
            </span>
          </div>
          {mobileOpen && (
            <button
              type="button"
              onClick={onCloseMobile}
              className="md:hidden p-1 rounded-lg text-[#7A869A] hover:bg-[#F4F7FB]"
              aria-label="Close navigation"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Menu Group */}
        <div>
          <p className="md:hidden lg:block px-3 mb-2 text-[10px] font-bold uppercase tracking-wider text-[#7A869A]">
            Menu
          </p>
          <div className="space-y-1">{renderItems(menuItems)}</div>
        </div>

        {/* Secondary Group */}
        {groupItems.length > 0 && (
          <div>
            <p className="md:hidden lg:block px-3 mb-2 text-[10px] font-bold uppercase tracking-wider text-[#7A869A]">
              {groupTitle}
            </p>
            <div className="space-y-1">{renderItems(groupItems)}</div>
          </div>
        )}
      </div>

      {/* Bottom CTA + Footer */}
      <div className="p-4 space-y-3 border-t border-[#E6EBF2]">
        {ctaCard && (
          <div
            className="md:hidden lg:block rounded-[18px] p-4 text-white shadow-md"
            style={{ background: 'linear-gradient(135deg, #0B3FA8 0%, #1E6BFF 100%)' }}
          >
            <p className="text-xs font-bold leading-snug">{ctaCard.title}</p>
            {ctaCard.subtitle && (
              <p className="text-[11px] text-blue-100/90 mt-1">{ctaCard.subtitle}</p>
            )}
            <button
              type="button"
              onClick={ctaCard.onClick}
              className={`mt-3 w-full py-2 px-3 rounded-xl text-xs font-bold transition-transform hover:scale-[1.02] ${
                ctaCard.isScanReport
                  ? 'bg-[#e11d48] hover:bg-[#be123c] text-white shadow-sm'
                  : 'bg-white text-[#0B4FD8] hover:bg-blue-50'
              }`}
            >
              {ctaCard.buttonLabel}
            </button>
          </div>
        )}

        <div className="space-y-1">
          {onSettings && (
            <button
              type="button"
              onClick={onSettings}
              className="w-full flex items-center space-x-2.5 px-3 py-2 rounded-xl text-xs font-medium text-[#526077] hover:bg-[#F4F7FB] hover:text-[#1B2437]"
            >
              <Settings className="w-4 h-4 text-[#7A869A] shrink-0" />
              <span className="md:hidden lg:inline">Settings</span>
            </button>
          )}
          {onHelp && (
            <button
              type="button"
              onClick={onHelp}
              className="w-full flex items-center space-x-2.5 px-3 py-2 rounded-xl text-xs font-medium text-[#526077] hover:bg-[#F4F7FB] hover:text-[#1B2437]"
            >
              <HelpCircle className="w-4 h-4 text-[#7A869A] shrink-0" />
              <span className="md:hidden lg:inline">Help Center</span>
            </button>
          )}
          {onLogout && (
            <button
              type="button"
              onClick={onLogout}
              className="w-full flex items-center space-x-2.5 px-3 py-2 rounded-xl text-xs font-medium text-[#E5484D] hover:bg-[#FDECEC]"
            >
              <LogOut className="w-4 h-4 shrink-0" />
              <span className="md:hidden lg:inline">Logout</span>
            </button>
          )}
        </div>
      </div>
    </aside>
  );
}

export function Topbar({
  title,
  searchValue,
  onSearchChange,
  searchPlaceholder = 'Search...',
  unreadCount = 0,
  onBellClick,
  userName,
  userRoleLabel,
  onProfileClick,
  onOpenMobileMenu,
}) {
  return (
    <header className="bg-white border-b border-[#E6EBF2] px-4 sm:px-6 py-3.5 flex items-center justify-between gap-4">
      <div className="flex items-center space-x-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="md:hidden p-2 rounded-xl border border-[#E6EBF2] text-[#1B2437] hover:bg-[#F4F7FB]"
          aria-label="Open menu"
        >
          <Menu className="w-4 h-4" />
        </button>
        <h1 className="text-lg sm:text-xl font-bold text-[#1B2437] tracking-tight">{title}</h1>
      </div>

      <div className="flex items-center space-x-3">
        {onSearchChange && (
          <div className="relative hidden sm:block w-56 lg:w-72">
            <Search className="w-4 h-4 text-[#7A869A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchValue}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={searchPlaceholder}
              aria-label={searchPlaceholder}
              className="w-full pl-9 pr-4 py-2 rounded-full bg-[#F4F7FB] border border-[#E6EBF2] text-xs text-[#1B2437] placeholder:text-[#7A869A] focus:outline-none focus:border-[#0B4FD8] focus:bg-white transition-colors"
            />
          </div>
        )}

        <button
          type="button"
          onClick={onBellClick}
          aria-label="Notifications"
          className="relative p-2.5 rounded-full bg-[#F4F7FB] border border-[#E6EBF2] text-[#1B2437] hover:border-[#0B4FD8] transition-colors"
        >
          <Bell className="w-4 h-4" />
          {unreadCount > 0 && (
            <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#E5484D]" />
          )}
        </button>

        <button
          type="button"
          onClick={onProfileClick}
          className="flex items-center space-x-2.5 pl-1 pr-2 py-1 rounded-full hover:bg-[#F4F7FB] transition-colors text-left"
        >
          <div className="w-8 h-8 rounded-full bg-[#0B4FD8] text-white flex items-center justify-center text-xs font-bold shrink-0">
            {userName?.charAt(0)?.toUpperCase() || 'U'}
          </div>
          <div className="hidden sm:block leading-tight">
            <p className="text-[10px] font-semibold text-[#7A869A] uppercase">{userRoleLabel}</p>
            <p className="text-xs font-bold text-[#1B2437] max-w-[120px] truncate">{userName}</p>
          </div>
        </button>
      </div>
    </header>
  );
}

export function AppShell({ sidebarProps, topbarProps, children }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-[calc(100vh-61px)] bg-[#F4F7FB] text-[#1B2437] flex">
      {mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-40 bg-black/40 md:hidden"
        />
      )}

      <Sidebar
        {...sidebarProps}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <Topbar {...topbarProps} onOpenMobileMenu={() => setMobileOpen(true)} />
        <main className="flex-1 p-4 sm:p-6 max-w-[1400px] w-full mx-auto space-y-5">
          {children}
        </main>
      </div>
    </div>
  );
}
