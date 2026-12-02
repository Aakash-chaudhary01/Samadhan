import React, { useState, useEffect, useMemo, useCallback } from 'react';
import axios from 'axios';
import confetti from 'canvas-confetti';
import { useAuth } from '../context/AuthContext';
import StatusTimeline from './StatusTimeline';
import Sidebar from './citizen/Sidebar';
import StatCard from './citizen/StatCard';
import ComplaintRow from './citizen/ComplaintRow';
import ProgressRing from './citizen/ProgressRing';
import CategoryBars from './citizen/CategoryBars';
import ActivityChart from './citizen/ActivityChart';
import QuickActions from './citizen/QuickActions';
import {
  FileText,
  CheckCircle2,
  Clock,
  AlertCircle,
  PlusCircle,
  Star,
  MapPin,
  Eye,
  X,
  Bell,
  Award,
  ExternalLink,
  Menu,
  Calendar,
  Search,
  RefreshCw,
} from 'lucide-react';

const PENDING_STATUSES = ['submitted', 'under_review'];
const IN_PROGRESS_STATUSES = ['assigned', 'in_progress'];
const RESOLVED_STATUSES = ['resolved', 'verified', 'closed'];

export default function CitizenDashboard({
  onNewComplaint,
  onOpenTrack,
  onOpenMap,
  onOpenChat,
  refreshTrigger = 0,
}) {
  const { user, logout, refreshUser } = useAuth();
  const [complaints, setComplaints] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [lastUpdatedAt, setLastUpdatedAt] = useState(Date.now());
  const [minutesAgo, setMinutesAgo] = useState(0);

  // Navigation & filtering
  const [activeTab, setActiveTab] = useState('dashboard');
  const [statusFilter, setStatusFilter] = useState('all');
  const [recentSearch, setRecentSearch] = useState('');
  const [recentStatusFilter, setRecentStatusFilter] = useState('all');
  const [recentCategoryFilter, setRecentCategoryFilter] = useState('all');
  const [selectedDate, setSelectedDate] = useState(null);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  // Modals
  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [feedbackTarget, setFeedbackTarget] = useState(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submittingFeedback, setSubmittingFeedback] = useState(false);
  const [feedbackSuccess, setFeedbackSuccess] = useState('');
  const [officeModalOpen, setOfficeModalOpen] = useState(false);

  // Local UI preferences
  const [prefs, setPrefs] = useState({
    emailAlerts: true,
    smsUpdates: true,
  });

  const fetchComplaints = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const res = await axios.get('/api/complaints');
      if (res.data?.success) {
        setComplaints(res.data.complaints || []);
        setLastUpdatedAt(Date.now());
        setMinutesAgo(0);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load your complaints. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchNotifications = useCallback(async () => {
    try {
      const res = await axios.get('/api/notifications');
      if (res.data?.success) {
        setNotifications(res.data.notifications || []);
        setUnreadCount(res.data.unreadCount || 0);
      }
    } catch {
      // Non-blocking
    }
  }, []);

  useEffect(() => {
    fetchComplaints();
    fetchNotifications();
  }, [fetchComplaints, fetchNotifications, refreshTrigger]);

  // Auto-refresh when window regains focus
  useEffect(() => {
    const onFocus = () => {
      fetchComplaints();
      fetchNotifications();
    };
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [fetchComplaints, fetchNotifications]);

  useEffect(() => {
    const timer = setInterval(() => {
      setMinutesAgo(Math.max(0, Math.floor((Date.now() - lastUpdatedAt) / 60000)));
    }, 30000);
    return () => clearInterval(timer);
  }, [lastUpdatedAt]);

  const markNotificationRead = async (id) => {
    try {
      await axios.patch(`/api/notifications/${id}/read`);
      fetchNotifications();
    } catch {
      // Ignore
    }
  };

  const markAllRead = async () => {
    try {
      await axios.patch('/api/notifications/read-all');
      fetchNotifications();
    } catch {
      // Ignore
    }
  };

  const handleFeedbackSubmit = async (e) => {
    e.preventDefault();
    if (!feedbackTarget) return;

    setSubmittingFeedback(true);
    try {
      const res = await axios.post(`/api/complaints/${feedbackTarget._id}/feedback`, {
        rating,
        comment,
      });

      if (res.data?.success) {
        setFeedbackSuccess('Feedback recorded! 10 recognition points credited.');
        confetti({ particleCount: 50, spread: 60 });
        refreshUser && refreshUser();
        fetchComplaints();
        setTimeout(() => {
          setFeedbackTarget(null);
          setFeedbackSuccess('');
          setComment('');
        }, 1800);
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Error submitting feedback.');
    } finally {
      setSubmittingFeedback(false);
    }
  };

  const stats = useMemo(() => {
    return {
      total: complaints.length,
      resolved: complaints.filter((c) => RESOLVED_STATUSES.includes(c.status)).length,
      inProgress: complaints.filter((c) => IN_PROGRESS_STATUSES.includes(c.status)).length,
      pending: complaints.filter((c) => PENDING_STATUSES.includes(c.status)).length,
    };
  }, [complaints]);

  const dateFilteredComplaints = useMemo(() => {
    if (!selectedDate) return complaints;
    return complaints.filter((c) => {
      if (!c.createdAt) return false;
      const d = new Date(c.createdAt);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
        d.getDate()
      ).padStart(2, '0')}`;
      return key === selectedDate;
    });
  }, [complaints, selectedDate]);

  const recentFiltered = useMemo(() => {
    const q = recentSearch.trim().toLowerCase();
    return dateFilteredComplaints
      .filter((c) => {
        if (recentStatusFilter === 'pending' && !PENDING_STATUSES.includes(c.status)) return false;
        if (recentStatusFilter === 'in_progress' && !IN_PROGRESS_STATUSES.includes(c.status)) return false;
        if (recentStatusFilter === 'resolved' && !RESOLVED_STATUSES.includes(c.status)) return false;
        if (recentCategoryFilter !== 'all' && c.category !== recentCategoryFilter) return false;
        if (q && !(c.title || '').toLowerCase().includes(q) && !(c.trackingId || '').toLowerCase().includes(q)) {
          return false;
        }
        return true;
      })
      .slice(0, 3);
  }, [dateFilteredComplaints, recentSearch, recentStatusFilter, recentCategoryFilter]);

  const fullListFiltered = useMemo(() => {
    return dateFilteredComplaints.filter((c) => {
      if (statusFilter === 'all') return true;
      if (statusFilter === 'resolved') return RESOLVED_STATUSES.includes(c.status);
      if (statusFilter === 'in_progress') return IN_PROGRESS_STATUSES.includes(c.status);
      if (statusFilter === 'pending') return PENDING_STATUSES.includes(c.status);
      return true;
    });
  }, [dateFilteredComplaints, statusFilter]);

  const availableCategories = useMemo(() => {
    return Array.from(new Set(complaints.map((c) => c.category).filter(Boolean)));
  }, [complaints]);

  const updatedLabel = minutesAgo === 0 ? 'Updated just now' : `Updated ${minutesAgo} min ago`;

  const navigateToComplaints = (filterKey) => {
    setStatusFilter(filterKey);
    setActiveTab('complaints');
  };

  return (
    <div className="min-h-[calc(100vh-61px)] bg-[#D8DFE6] text-slate-800 p-4 sm:p-6">
      {mobileSidebarOpen && (
        <div
          onClick={() => setMobileSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-black/50 md:hidden"
        />
      )}

      <div className="max-w-[1400px] mx-auto flex gap-6 items-stretch">
        {/* ZONE A: Left Sidebar */}
        <Sidebar
          user={user}
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          onNewComplaint={onNewComplaint}
          onLogout={logout}
          unreadNotifications={unreadCount}
          complaints={complaints}
          selectedDate={selectedDate}
          onSelectDate={(d) => {
            setSelectedDate(d);
            if (d && activeTab !== 'dashboard' && activeTab !== 'complaints') {
              setActiveTab('complaints');
            }
          }}
          mobileOpen={mobileSidebarOpen}
          onCloseMobile={() => setMobileSidebarOpen(false)}
        />

        {/* Right Main Workspace */}
        <div className="flex-1 min-w-0 space-y-5">
          {/* Mobile Header */}
          <div className="flex md:hidden items-center justify-between bg-white rounded-2xl px-4 py-3 shadow-sm border border-slate-200/70">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              aria-label="Open menu"
              className="flex items-center space-x-2 text-xs font-bold text-[#23284A]"
            >
              <Menu className="w-5 h-5 text-[#0B4F6C]" />
              <span className="capitalize">{activeTab.replace('_', ' ')}</span>
            </button>
            <button
              type="button"
              onClick={onNewComplaint}
              className="px-3.5 py-1.5 rounded-full bg-[#e11d48] hover:bg-[#be123c] text-white text-xs font-bold flex items-center space-x-1"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>Report</span>
            </button>
          </div>

          {/* Error State with Retry */}
          {error && (
            <div className="bg-white border border-rose-200 rounded-[18px] p-4 flex items-center justify-between gap-4 shadow-sm">
              <div className="flex items-center space-x-2.5 text-xs text-rose-700 font-semibold">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
              <button
                type="button"
                onClick={fetchComplaints}
                className="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold flex items-center space-x-1"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Retry</span>
              </button>
            </div>
          )}

          {/* Active Calendar Date Filter Pill */}
          {selectedDate && (
            <div className="flex items-center justify-between bg-white rounded-2xl px-4 py-2.5 shadow-sm border border-teal-200 text-xs">
              <div className="flex items-center space-x-2 text-[#23284A] font-semibold">
                <Calendar className="w-4 h-4 text-[#0B4F6C]" />
                <span>
                  Filtered by date: <strong className="text-[#0B4F6C]">{selectedDate}</strong> ({dateFilteredComplaints.length})
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDate(null)}
                className="text-xs font-bold text-rose-600 hover:underline"
              >
                Clear date
              </button>
            </div>
          )}

          {activeTab === 'dashboard' && (
            <>
              {/* ZONE B: Top Row - 4 Colored Stat Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <StatCard
                  title="Total Complaints"
                  count={stats.total}
                  updatedLabel={updatedLabel}
                  icon={FileText}
                  variant="teal"
                  loading={loading}
                  onClick={() => navigateToComplaints('all')}
                />
                <StatCard
                  title="Resolved"
                  count={stats.resolved}
                  updatedLabel={updatedLabel}
                  icon={CheckCircle2}
                  variant="amber"
                  loading={loading}
                  onClick={() => navigateToComplaints('resolved')}
                />
                <StatCard
                  title="In Progress"
                  count={stats.inProgress}
                  updatedLabel={updatedLabel}
                  icon={Clock}
                  variant="teal"
                  loading={loading}
                  onClick={() => navigateToComplaints('in_progress')}
                />
                <StatCard
                  title="Pending"
                  count={stats.pending}
                  updatedLabel={updatedLabel}
                  icon={AlertCircle}
                  variant="navy"
                  loading={loading}
                  onClick={() => navigateToComplaints('pending')}
                />
              </div>

              {/* ZONE C: Main Grid */}
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
                {/* Middle-Left: My Recent Complaints */}
                <div className="xl:col-span-7 bg-white rounded-[18px] p-5 shadow-sm border border-slate-200/70 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-[#23284A]">My Recent Complaints</h3>
                    <button
                      type="button"
                      onClick={() => navigateToComplaints('all')}
                      className="text-xs font-bold text-[#0B4F6C] hover:underline focus:outline-none focus:ring-2 focus:ring-[#0B4F6C] rounded"
                    >
                      View All
                    </button>
                  </div>

                  {/* Search & Filter by Status / Category */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={recentSearch}
                        onChange={(e) => setRecentSearch(e.target.value)}
                        placeholder="Search title or ID..."
                        aria-label="Search recent complaints"
                        className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-[#23284A] focus:outline-none focus:border-[#0B4F6C]"
                      />
                    </div>
                    <select
                      value={recentStatusFilter}
                      onChange={(e) => setRecentStatusFilter(e.target.value)}
                      aria-label="Filter recent complaints by status"
                      className="px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-[#23284A] focus:outline-none focus:border-[#0B4F6C]"
                    >
                      <option value="all">All Statuses</option>
                      <option value="pending">Pending</option>
                      <option value="in_progress">In Progress</option>
                      <option value="resolved">Resolved</option>
                    </select>
                    <select
                      value={recentCategoryFilter}
                      onChange={(e) => setRecentCategoryFilter(e.target.value)}
                      aria-label="Filter recent complaints by category"
                      className="px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-[#23284A] focus:outline-none focus:border-[#0B4F6C]"
                    >
                      <option value="all">All Categories</option>
                      {availableCategories.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>

                  {loading ? (
                    <div className="space-y-3">
                      {[1, 2, 3].map((i) => (
                        <div key={i} className="h-16 rounded-xl bg-slate-100 animate-pulse" />
                      ))}
                    </div>
                  ) : recentFiltered.length === 0 ? (
                    <div className="py-10 text-center text-slate-500 text-xs">
                      <p className="font-semibold text-[#23284A] mb-1">
                        {complaints.length === 0
                          ? 'No complaints yet - Report your first issue'
                          : 'No complaints match your filters'}
                      </p>
                      <button
                        type="button"
                        onClick={onNewComplaint}
                        className="mt-2 px-4 py-2 rounded-full bg-[#e11d48] hover:bg-[#be123c] text-white font-bold text-xs transition-colors"
                      >
                        Scan &amp; Report
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {recentFiltered.map((item) => (
                        <ComplaintRow
                          key={item._id}
                          complaint={item}
                          onClick={(c) => setSelectedComplaint(c)}
                        />
                      ))}
                    </div>
                  )}
                </div>

                {/* Middle-Right: Complaints by Category */}
                <div className="xl:col-span-5">
                  <CategoryBars complaints={complaints} loading={loading} />
                </div>

                {/* Bottom-Left: Monthly Activity Line Chart */}
                <div className="xl:col-span-8">
                  <ActivityChart complaints={complaints} />
                </div>

                {/* Bottom-Right: Quick Actions */}
                <div className="xl:col-span-4">
                  <QuickActions
                    onNewComplaint={onNewComplaint}
                    onOpenTrack={onOpenTrack}
                    onOpenOffice={() => setOfficeModalOpen(true)}
                    onOpenChat={onOpenChat}
                  />
                </div>
              </div>
            </>
          )}

          {/* MY COMPLAINTS FULL LIST VIEW */}
          {activeTab === 'complaints' && (
            <div className="space-y-5">
              <div className="bg-white rounded-[18px] p-5 shadow-sm border border-slate-200/70 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-extrabold text-[#23284A]">My Complaints</h2>
                  <p className="text-xs text-slate-500">
                    Track real-time municipal progress and rate resolved issues (+10 points).
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {[
                    { key: 'all', label: `All (${dateFilteredComplaints.length})` },
                    { key: 'pending', label: `Pending (${stats.pending})` },
                    { key: 'in_progress', label: `In Progress (${stats.inProgress})` },
                    { key: 'resolved', label: `Resolved (${stats.resolved})` },
                  ].map((tab) => (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setStatusFilter(tab.key)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                        statusFilter === tab.key
                          ? 'bg-[#0B4F6C] text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              {loading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="h-48 rounded-[18px] bg-white/70 animate-pulse" />
                  ))}
                </div>
              ) : fullListFiltered.length === 0 ? (
                <div className="bg-white rounded-[18px] p-12 text-center shadow-sm border border-dashed border-slate-300">
                  <p className="text-sm font-bold text-[#23284A] mb-1">
                    No complaints yet - Report your first issue
                  </p>
                  <button
                    type="button"
                    onClick={onNewComplaint}
                    className="mt-3 px-4 py-2 rounded-full bg-[#e11d48] hover:bg-[#be123c] text-white text-xs font-bold"
                  >
                    Scan &amp; Report
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {fullListFiltered.map((item) => {
                    const isResolved = RESOLVED_STATUSES.includes(item.status);
                    const isInProgress = IN_PROGRESS_STATUSES.includes(item.status);
                    return (
                      <div
                        key={item._id}
                        className="bg-white rounded-[18px] p-5 shadow-sm border border-slate-200/70 flex flex-col justify-between hover:border-slate-300 transition-all"
                      >
                        <div>
                          <div className="flex items-center justify-between mb-3">
                            <span className="font-mono text-[11px] font-bold text-[#0B4F6C] bg-teal-50 px-2 py-0.5 rounded">
                              {item.trackingId}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold capitalize ${
                                isResolved
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : item.status === 'rejected'
                                  ? 'bg-rose-50 text-rose-700'
                                  : 'bg-amber-50 text-amber-700'
                              }`}
                            >
                              {(item.status || 'submitted').replace('_', ' ')}
                            </span>
                          </div>

                          <div className="flex items-start space-x-3 mb-3">
                            <ProgressRing
                              percent={isResolved ? 100 : isInProgress ? 60 : 25}
                              color={isResolved ? '#10b981' : isInProgress ? '#F4B655' : '#0B4F6C'}
                            />
                            <div className="min-w-0">
                              <h3 className="text-sm font-bold text-[#23284A] line-clamp-1">
                                {item.title}
                              </h3>
                              <p className="text-[11px] text-slate-500 mt-0.5">{item.category}</p>
                            </div>
                          </div>

                          <p className="text-xs text-slate-600 mb-3 line-clamp-2">{item.description}</p>

                          <div className="flex items-center space-x-1.5 text-[11px] text-slate-500 mb-4">
                            <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                            <span className="truncate">
                              {item.location?.ward || 'Ward'} • {item.location?.address || 'Site'}
                            </span>
                          </div>
                        </div>

                        <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => setSelectedComplaint(item)}
                            className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-[#23284A] text-xs font-bold flex items-center space-x-1.5 transition-colors"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Timeline</span>
                          </button>

                          {isResolved && !item.feedback?.rating && (
                            <button
                              type="button"
                              onClick={() => setFeedbackTarget(item)}
                              className="px-3 py-1.5 rounded-lg bg-[#F4B655] hover:bg-amber-400 text-[#23284A] text-xs font-bold flex items-center space-x-1.5 transition-colors"
                            >
                              <Star className="w-3.5 h-3.5" />
                              <span>Rate (+10 pts)</span>
                            </button>
                          )}

                          {item.feedback?.rating && (
                            <div className="flex items-center space-x-1 text-xs font-bold text-amber-600">
                              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                              <span>{item.feedback.rating}/5 Rated</span>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* NOTIFICATIONS VIEW */}
          {activeTab === 'notifications' && (
            <div className="bg-white rounded-[18px] p-6 shadow-sm border border-slate-200/70 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-extrabold text-[#23284A]">Notifications</h2>
                  <p className="text-xs text-slate-500">
                    Real-time status updates and recognition alerts ({unreadCount} unread).
                  </p>
                </div>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={markAllRead}
                    className="px-3 py-1.5 rounded-xl bg-[#0B4F6C] text-white text-xs font-bold"
                  >
                    Mark all as read
                  </button>
                )}
              </div>

              {notifications.length === 0 ? (
                <div className="py-12 text-center text-xs text-slate-500">
                  <Bell className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                  <p className="font-semibold text-[#23284A]">No notifications yet</p>
                  <p>Updates about your reported issues will appear here.</p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {notifications.map((n) => (
                    <div
                      key={n._id}
                      className={`py-3.5 px-3 rounded-xl flex items-start justify-between gap-4 ${
                        n.isRead ? 'bg-white' : 'bg-teal-50/50'
                      }`}
                    >
                      <div className="space-y-0.5">
                        <p className="text-xs font-bold text-[#23284A]">{n.title || 'Status Update'}</p>
                        <p className="text-xs text-slate-600">{n.message}</p>
                        <p className="text-[10px] text-slate-400">
                          {n.createdAt ? new Date(n.createdAt).toLocaleString() : ''}
                        </p>
                      </div>
                      {!n.isRead && (
                        <button
                          type="button"
                          onClick={() => markNotificationRead(n._id)}
                          className="text-[11px] font-bold text-[#0B4F6C] hover:underline shrink-0"
                        >
                          Mark read
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* PROFILE VIEW */}
          {activeTab === 'profile' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="bg-white rounded-[18px] p-6 shadow-sm border border-slate-200/70 space-y-4">
                <h2 className="text-lg font-extrabold text-[#23284A]">Citizen Profile</h2>
                <div className="flex items-center space-x-4">
                  <div className="w-14 h-14 rounded-2xl bg-[#0B4F6C] text-white flex items-center justify-center text-xl font-black">
                    {user?.name?.charAt(0)?.toUpperCase() || 'C'}
                  </div>
                  <div>
                    <p className="text-base font-bold text-[#23284A]">{user?.name}</p>
                    <p className="text-xs text-slate-500">{user?.email}</p>
                    <span className="inline-block mt-1 px-2.5 py-0.5 rounded-full bg-teal-50 text-[#0B4F6C] text-[10px] font-bold">
                      {user?.ward || 'Ward 1'} • Citizen
                    </span>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                  <div>
                    <p className="text-xs text-slate-500">Civic Recognition Points</p>
                    <p className="text-2xl font-black text-[#23284A]">{user?.points || 0} pts</p>
                  </div>
                  <Award className="w-8 h-8 text-[#F4B655]" />
                </div>

                <div className="p-3 rounded-xl bg-slate-50 text-[11px] text-slate-600 flex items-center justify-between">
                  <span>Need statutory escalation?</span>
                  <a
                    href="https://pgportal.gov.in"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#0B4F6C] font-bold flex items-center space-x-1 hover:underline"
                  >
                    <span>CPGRAMS</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>

              <div className="bg-white rounded-[18px] p-6 shadow-sm border border-slate-200/70 space-y-4">
                <h2 className="text-lg font-extrabold text-[#23284A]">Earned Badges</h2>
                {(user?.badges || []).length > 0 ? (
                  <div className="space-y-2.5">
                    {user.badges.map((b) => (
                      <div key={b.id} className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center space-x-3">
                        <Star className="w-5 h-5 text-[#F4B655] fill-[#F4B655] shrink-0" />
                        <div>
                          <p className="text-xs font-bold text-[#23284A]">{b.name}</p>
                          <p className="text-[11px] text-slate-500">{b.description}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-500">
                    Submit your first verified civic issue to unlock the <strong>Civic Scout</strong> badge!
                  </p>
                )}
              </div>
            </div>
          )}

          {/* SETTINGS VIEW */}
          {activeTab === 'settings' && (
            <div className="bg-white rounded-[18px] p-6 shadow-sm border border-slate-200/70 space-y-4 max-w-2xl">
              <h2 className="text-lg font-extrabold text-[#23284A]">Dashboard Preferences</h2>
              <p className="text-xs text-slate-500">Customize your local notification preferences.</p>

              <div className="divide-y divide-slate-100">
                {[
                  { key: 'emailAlerts', title: 'Email Status Alerts', desc: 'Receive updates when a field worker is assigned.' },
                  { key: 'smsUpdates', title: 'Resolution Reminders', desc: 'Prompt to rate completed civic work (+10 pts).' },
                ].map((item) => (
                  <div key={item.key} className="py-3.5 flex items-center justify-between">
                    <div>
                      <p className="text-xs font-bold text-[#23284A]">{item.title}</p>
                      <p className="text-[11px] text-slate-500">{item.desc}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPrefs((p) => ({ ...p, [item.key]: !p[item.key] }))}
                      className={`w-10 h-5 rounded-full transition-colors p-0.5 ${
                        prefs[item.key] ? 'bg-[#0B4F6C]' : 'bg-slate-300'
                      }`}
                    >
                      <div
                        className={`w-4 h-4 rounded-full bg-white transition-transform ${
                          prefs[item.key] ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Detail & Timeline Modal */}
      {selectedComplaint && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="relative w-full max-w-2xl bg-[#0f131a] border border-white/15 rounded-3xl p-6 max-h-[90vh] overflow-y-auto text-slate-100 shadow-2xl">
            <button
              type="button"
              onClick={() => setSelectedComplaint(null)}
              aria-label="Close timeline"
              className="absolute top-5 right-5 text-slate-400 hover:text-white p-1 rounded-full hover:bg-white/10"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="mb-4">
              <span className="text-xs font-mono font-bold text-rose-400 bg-rose-500/10 px-2 py-0.5 rounded border border-rose-500/20">
                {selectedComplaint.trackingId}
              </span>
              <h2 className="text-xl font-black text-white mt-2">{selectedComplaint.title}</h2>
              <p className="text-xs text-slate-400">{selectedComplaint.description}</p>
            </div>

            <StatusTimeline complaint={selectedComplaint} />
          </div>
        </div>
      )}

      {/* Feedback Modal */}
      {feedbackTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="relative w-full max-w-md bg-[#0f131a] border border-white/15 rounded-3xl p-6 text-slate-100 shadow-2xl">
            <button
              type="button"
              onClick={() => setFeedbackTarget(null)}
              aria-label="Close feedback modal"
              className="absolute top-4 right-4 text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-lg font-bold text-white mb-1">Rate Issue Resolution</h3>
            <p className="text-xs text-slate-400 mb-4">
              How satisfied are you with the municipal squad&apos;s remediation for #{feedbackTarget.trackingId}?
            </p>

            {feedbackSuccess && (
              <div className="mb-4 p-3 rounded-xl bg-emerald-500/20 text-emerald-300 text-xs flex items-center space-x-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{feedbackSuccess}</span>
              </div>
            )}

            <form onSubmit={handleFeedbackSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-2">Rating (1 to 5 Stars)</label>
                <div className="flex items-center space-x-3">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <button
                      type="button"
                      key={s}
                      onClick={() => setRating(s)}
                      className={`p-2 rounded-xl transition-all ${
                        rating >= s ? 'bg-amber-500/20 text-amber-400' : 'bg-white/5 text-slate-600'
                      }`}
                    >
                      <Star className={`w-6 h-6 ${rating >= s ? 'fill-amber-400' : ''}`} />
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Citizen Feedback Comment</label>
                <textarea
                  rows={3}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Is the road properly leveled? Is all garbage removed cleanly?"
                  className="w-full px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-white text-xs focus:outline-none focus:border-rose-500"
                />
              </div>

              <button
                type="submit"
                disabled={submittingFeedback}
                className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold tracking-wide transition-all shadow-lg flex items-center justify-center space-x-2"
              >
                {submittingFeedback ? <span>Submitting...</span> : <span>Submit &amp; Collect 10 Points</span>}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Municipal Office Contact Modal */}
      {officeModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="relative w-full max-w-md bg-white rounded-3xl p-6 text-slate-800 shadow-2xl">
            <button
              type="button"
              onClick={() => setOfficeModalOpen(false)}
              aria-label="Close municipal office modal"
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-700"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-lg font-extrabold text-[#23284A] mb-1">Municipal Office Desk</h3>
            <p className="text-xs text-slate-500 mb-4">
              Direct civic coordination contacts for {user?.ward || 'your ward'}.
            </p>
            <div className="space-y-3 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                <p className="font-bold text-[#23284A]">24×7 Civic Helpline</p>
                <p className="text-slate-600">1800-11-3110 (Toll-Free)</p>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                <p className="font-bold text-[#23284A]">Ward Nodal Desk</p>
                <p className="text-slate-600">grievance@delhimunicipal.gov.in</p>
              </div>
              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setOfficeModalOpen(false);
                    onOpenMap && onOpenMap();
                  }}
                  className="px-4 py-2 rounded-xl bg-[#0B4F6C] text-white font-bold text-xs"
                >
                  Open Ward Hotspot Map
                </button>
                <a
                  href="https://pgportal.gov.in"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-bold text-[#0B4F6C] hover:underline flex items-center space-x-1"
                >
                  <span>CPGRAMS</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
