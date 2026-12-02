import React, { useState, useEffect, useMemo, useCallback } from 'react';
import axios from 'axios';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { useAuth } from '../context/AuthContext';
import StatusTimeline from './StatusTimeline';
import ComplaintMap from './shared/ComplaintMap';
import {
  AppShell,
  StatCard,
  AlertCard,
  ActivityCard,
  PaginationDots,
  StatusBadge,
  EmptyState,
  Skeleton,
  ErrorState,
} from './shared/DashboardDesignSystem';
import {
  LayoutGrid,
  FileText,
  Map as MapIcon,
  Building2,
  BarChart3,
  Calendar as CalendarIcon,
  Clock,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  Eye,
  X,
  RefreshCw,
  Trash2,
  Construction,
  Droplets,
  Lightbulb,
  Waves,
  Key,
  Users,
  Download,
  ArrowUpDown,
  MessageSquarePlus,
} from 'lucide-react';

const PENDING_STATUSES = ['submitted', 'under_review'];
const IN_PROGRESS_STATUSES = ['assigned', 'in_progress'];
const RESOLVED_STATUSES = ['resolved', 'verified', 'closed'];
const PIE_COLORS = ['#0B4FD8', '#22A559', '#F4B655', '#E5484D', '#6D4AFF', '#0EA5E9'];

function getCategoryIcon(category = '') {
  if (category.includes('Garbage') || category.includes('Sanitation')) return Trash2;
  if (category.includes('Potholes') || category.includes('Road')) return Construction;
  if (category.includes('Water')) return Droplets;
  if (category.includes('Streetlight')) return Lightbulb;
  if (category.includes('Drainage')) return Waves;
  return FileText;
}

function formatTimeAgo(dateStr) {
  if (!dateStr) return 'Recently';
  const diffMs = Date.now() - new Date(dateStr).getTime();
  const mins = Math.max(1, Math.floor(diffMs / 60000));
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} hr${hrs > 1 ? 's' : ''} ago`;
  const days = Math.floor(hrs / 24);
  return `${days} day${days > 1 ? 's' : ''} ago`;
}

function computeMonthTrend(items, statusList = null) {
  const now = new Date();
  const thisMonth = now.getMonth();
  const thisYear = now.getFullYear();
  const prevMonth = thisMonth === 0 ? 11 : thisMonth - 1;
  const prevYear = thisMonth === 0 ? thisYear - 1 : thisYear;

  let currentCount = 0;
  let prevCount = 0;
  items.forEach((c) => {
    if (statusList && !statusList.includes(c.status)) return;
    const d = new Date(c.createdAt);
    if (d.getMonth() === thisMonth && d.getFullYear() === thisYear) currentCount += 1;
    if (d.getMonth() === prevMonth && d.getFullYear() === prevYear) prevCount += 1;
  });

  if (prevCount === 0) return currentCount > 0 ? currentCount * 100 : 0;
  return ((currentCount - prevCount) / prevCount) * 100;
}

export default function AdminDashboard({ onOpenChat }) {
  const { user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [searchQuery, setSearchQuery] = useState('');
  const [activityPage, setActivityPage] = useState(0);
  const [selectedMapComplaintId, setSelectedMapComplaintId] = useState(null);

  // Table filters & sorting & pagination
  const [statusFilter, setStatusFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [wardFilter, setWardFilter] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [sortBy, setSortBy] = useState('date');
  const [sortDir, setSortDir] = useState('desc');
  const [tablePage, setTablePage] = useState(1);
  const pageSize = 8;

  // Data state
  const [overview, setOverview] = useState(null);
  const [complaints, setComplaints] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [staff, setStaff] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Modals
  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [noteModalTarget, setNoteModalTarget] = useState(null);
  const [noteText, setNoteText] = useState('');
  const [noteStatus, setNoteStatus] = useState('in_progress');

  // Forms
  const [invEmail, setInvEmail] = useState('');
  const [invRole, setInvRole] = useState('field_worker');
  const [invMsg, setInvMsg] = useState('');
  const [newDeptName, setNewDeptName] = useState('');
  const [newDeptCode, setNewDeptCode] = useState('');

  const loadAllData = useCallback(async (silent = false) => {
    try {
      if (!silent) setLoading(true);
      setError('');
      const [ovRes, compRes, deptRes, staffRes, auditRes] = await Promise.all([
        axios.get('/api/admin/overview').catch(() => ({ data: {} })),
        axios.get('/api/complaints'),
        axios.get('/api/departments').catch(() => ({ data: {} })),
        axios.get('/api/admin/staff').catch(() => ({ data: {} })),
        axios.get('/api/admin/audit-logs').catch(() => ({ data: {} })),
      ]);

      if (ovRes.data?.success) setOverview(ovRes.data);
      if (compRes.data?.success) setComplaints(compRes.data.complaints || []);
      if (deptRes.data?.success) setDepartments(deptRes.data.departments || []);
      if (staffRes.data?.success) setStaff(staffRes.data.staff || []);
      if (auditRes.data?.success) setAuditLogs(auditRes.data.logs || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load municipal operations data.');
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAllData();
    const interval = setInterval(() => loadAllData(true), 45000);
    const onFocus = () => loadAllData(true);
    window.addEventListener('focus', onFocus);
    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', onFocus);
    };
  }, [loadAllData]);

  const handleAssign = async (complaintId, assignedDepartment, assignedTo, priority) => {
    try {
      await axios.patch(`/api/complaints/${complaintId}/status`, {
        status: 'assigned',
        assignedDepartment,
        assignedTo,
        priority,
        note: `Assigned to ${assignedDepartment} by Municipal Admin`,
      });
      loadAllData(true);
    } catch (err) {
      alert(err.response?.data?.message || 'Assignment failed');
    }
  };

  const handleStatusChange = async (complaintId, newStatus, customNote = '') => {
    try {
      await axios.patch(`/api/complaints/${complaintId}/status`, {
        status: newStatus,
        note: customNote || `Status updated to ${newStatus.replace('_', ' ')} by Municipal Admin`,
      });
      loadAllData(true);
    } catch (err) {
      alert(err.response?.data?.message || 'Status update failed');
    }
  };

  const handleNoteSubmit = async (e) => {
    e.preventDefault();
    if (!noteModalTarget) return;
    await handleStatusChange(noteModalTarget._id, noteStatus, noteText);
    setNoteModalTarget(null);
    setNoteText('');
  };

  const handleCreateInvitation = async (e) => {
    e.preventDefault();
    try {
      const res = await axios.post('/api/auth/create-invitation', {
        email: invEmail,
        role: invRole,
        department: departments[0]?.name || 'Roads & Infrastructure',
        ward: 'Ward 4',
      });
      if (res.data?.success) {
        setInvMsg(`Generated Code: ${res.data.invitation.code}`);
        setInvEmail('');
        loadAllData(true);
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Error generating invitation');
    }
  };

  const handleAddDepartment = async (e) => {
    e.preventDefault();
    try {
      const res = await axios.post('/api/departments', {
        name: newDeptName,
        code: newDeptCode,
        slaHours: 48,
      });
      if (res.data?.success) {
        setNewDeptName('');
        setNewDeptCode('');
        loadAllData(true);
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Error configuring department');
    }
  };

  const searchedComplaints = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return complaints;
    return complaints.filter(
      (c) =>
        (c.title || '').toLowerCase().includes(q) ||
        (c.trackingId || '').toLowerCase().includes(q) ||
        (c.category || '').toLowerCase().includes(q) ||
        (c.location?.ward || '').toLowerCase().includes(q) ||
        (c.citizen?.name || c.reporterName || '').toLowerCase().includes(q)
    );
  }, [complaints, searchQuery]);

  const uniqueCategories = useMemo(
    () => Array.from(new Set(complaints.map((c) => c.category).filter(Boolean))),
    [complaints]
  );
  const uniqueWards = useMemo(
    () => Array.from(new Set(complaints.map((c) => c.location?.ward).filter(Boolean))),
    [complaints]
  );

  const filteredTableComplaints = useMemo(() => {
    const list = searchedComplaints.filter((c) => {
      if (statusFilter === 'pending' && !PENDING_STATUSES.includes(c.status)) return false;
      if (statusFilter === 'in_progress' && !IN_PROGRESS_STATUSES.includes(c.status)) return false;
      if (statusFilter === 'resolved' && !RESOLVED_STATUSES.includes(c.status)) return false;
      if (statusFilter === 'escalated' && !['urgent', 'high'].includes(c.priority) && c.status !== 'rejected') {
        return false;
      }
      if (categoryFilter !== 'all' && c.category !== categoryFilter) return false;
      if (wardFilter !== 'all' && c.location?.ward !== wardFilter) return false;
      if (dateFrom && new Date(c.createdAt) < new Date(dateFrom)) return false;
      if (dateTo && new Date(c.createdAt) > new Date(`${dateTo}T23:59:59`)) return false;
      return true;
    });

    const priorityRank = { urgent: 4, high: 3, medium: 2, low: 1 };
    return [...list].sort((a, b) => {
      let cmp = 0;
      if (sortBy === 'date') cmp = new Date(a.createdAt) - new Date(b.createdAt);
      else if (sortBy === 'priority') cmp = (priorityRank[a.priority] || 0) - (priorityRank[b.priority] || 0);
      else if (sortBy === 'status') cmp = (a.status || '').localeCompare(b.status || '');
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [searchedComplaints, statusFilter, categoryFilter, wardFilter, dateFrom, dateTo, sortBy, sortDir]);

  const totalTablePages = Math.max(1, Math.ceil(filteredTableComplaints.length / pageSize));
  const paginatedTable = filteredTableComplaints.slice((tablePage - 1) * pageSize, tablePage * pageSize);

  const stats = useMemo(() => {
    return {
      total: complaints.length,
      pending: complaints.filter((c) => PENDING_STATUSES.includes(c.status)).length,
      inProgress: complaints.filter((c) => IN_PROGRESS_STATUSES.includes(c.status)).length,
      resolved: complaints.filter((c) => RESOLVED_STATUSES.includes(c.status)).length,
      totalTrend: computeMonthTrend(complaints, null),
      pendingTrend: computeMonthTrend(complaints, PENDING_STATUSES),
      inProgressTrend: computeMonthTrend(complaints, IN_PROGRESS_STATUSES),
      resolvedTrend: computeMonthTrend(complaints, RESOLVED_STATUSES),
    };
  }, [complaints]);

  // Alert Overview: SLA overdue (>7 days), ward clusters, urgent priority
  const alerts = useMemo(() => {
    const wardOpenCount = {};
    complaints.forEach((c) => {
      if (!RESOLVED_STATUSES.includes(c.status)) {
        const w = c.location?.ward || 'Ward 1';
        wardOpenCount[w] = (wardOpenCount[w] || 0) + 1;
      }
    });

    return searchedComplaints
      .filter((c) => !['verified', 'closed'].includes(c.status))
      .map((c) => {
        const ageDays = Math.floor((Date.now() - new Date(c.createdAt).getTime()) / (1000 * 60 * 60 * 24));
        const wardCount = wardOpenCount[c.location?.ward || 'Ward 1'] || 0;
        let alertTitle = 'Pending Dispatch';
        let variant = 'warning';

        if (c.priority === 'urgent') {
          alertTitle = 'Urgent Escalation';
          variant = 'danger';
        } else if (ageDays > 7 && PENDING_STATUSES.includes(c.status)) {
          alertTitle = `SLA Breached (${ageDays}d pending)`;
          variant = 'danger';
        } else if (wardCount >= 3) {
          alertTitle = `Ward Cluster (${wardCount} open)`;
          variant = 'warning';
        } else if (c.status === 'resolved') {
          alertTitle = 'Ready for Verification';
          variant = 'success';
        }

        return { complaint: c, alertTitle, variant };
      })
      .slice(0, 4);
  }, [searchedComplaints, complaints]);

  const totalActivityPages = Math.max(1, Math.ceil(searchedComplaints.length / 2));
  const visibleActivities = searchedComplaints.slice(activityPage * 2, activityPage * 2 + 2);

  const exportCsv = () => {
    const headers = ['TrackingID', 'Title', 'Citizen', 'Category', 'Ward', 'Date', 'Priority', 'Status', 'AssignedTo'];
    const rows = filteredTableComplaints.map((c) => [
      c.trackingId,
      `"${(c.title || '').replace(/"/g, '""')}"`,
      `"${(c.citizen?.name || c.reporterName || 'Citizen').replace(/"/g, '""')}"`,
      `"${c.category || ''}"`,
      `"${c.location?.ward || ''}"`,
      c.createdAt ? new Date(c.createdAt).toISOString().slice(0, 10) : '',
      c.priority,
      c.status,
      `"${c.assignedTo?.name || c.assignedDepartment || 'Unassigned'}"`,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `samadhan-complaints-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const toggleSort = (col) => {
    if (sortBy === col) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else {
      setSortBy(col);
      setSortDir('desc');
    }
  };

  const openFilteredList = (filterKey) => {
    setStatusFilter(filterKey);
    setTablePage(1);
    setActiveTab('complaints');
  };

  const sidebarProps = {
    activeId: activeTab === 'complaints' && statusFilter !== 'all' ? `filter_${statusFilter}` : activeTab,
    onSelect: (id) => {
      if (id.startsWith('filter_')) {
        openFilteredList(id.replace('filter_', ''));
      } else {
        setStatusFilter('all');
        setActiveTab(id);
      }
    },
    menuItems: [
      { id: 'dashboard', label: 'Dashboard', icon: LayoutGrid },
      { id: 'complaints', label: 'All Complaints', icon: FileText },
      { id: 'map', label: 'Map Overview', icon: MapIcon },
      { id: 'departments', label: 'Departments/Teams', icon: Building2 },
      { id: 'reports', label: 'Reports', icon: BarChart3 },
      { id: 'calendar', label: 'Calendar & Audit', icon: CalendarIcon },
    ],
    groupTitle: 'Status',
    groupItems: [
      { id: 'filter_pending', label: 'Pending', icon: AlertCircle },
      { id: 'filter_in_progress', label: 'In Progress', icon: Clock },
      { id: 'filter_resolved', label: 'Resolved', icon: CheckCircle2 },
      { id: 'filter_escalated', label: 'Escalated', icon: AlertTriangle },
    ],
    onHelp: onOpenChat,
    onLogout: logout,
  };

  const topbarTitles = {
    dashboard: 'Admin Dashboard',
    complaints: 'All Complaints',
    map: 'Complaints Map Overview',
    departments: 'Departments & Teams',
    reports: 'Reports & Analytics',
    calendar: 'Audit & Activity Log',
  };

  const topbarProps = {
    title: topbarTitles[activeTab] || 'Admin Dashboard',
    searchValue: searchQuery,
    onSearchChange: (val) => {
      setSearchQuery(val);
      setActivityPage(0);
      setTablePage(1);
    },
    searchPlaceholder: 'Search ID, citizen, ward, category...',
    unreadCount: alerts.length,
    onBellClick: () => openFilteredList('pending'),
    userName: user?.name || 'Admin',
    userRoleLabel: 'Municipal Admin',
    onProfileClick: () => setActiveTab('reports'),
  };

  const renderManagementTable = () => (
    <div className="bg-white rounded-[18px] border border-[#E6EBF2] p-5 shadow-[0_2px_12px_rgba(27,36,55,0.04)] space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-sm font-bold text-[#1B2437]">
          Complaints Management ({filteredTableComplaints.length})
        </h3>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setTablePage(1);
            }}
            aria-label="Filter by status"
            className="px-2.5 py-1.5 rounded-xl bg-[#F4F7FB] border border-[#E6EBF2] text-xs font-semibold text-[#1B2437]"
          >
            <option value="all">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="in_progress">In Progress</option>
            <option value="resolved">Resolved</option>
            <option value="escalated">Escalated</option>
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setTablePage(1);
            }}
            aria-label="Filter by category"
            className="px-2.5 py-1.5 rounded-xl bg-[#F4F7FB] border border-[#E6EBF2] text-xs font-semibold text-[#1B2437]"
          >
            <option value="all">All Categories</option>
            {uniqueCategories.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>

          <select
            value={wardFilter}
            onChange={(e) => {
              setWardFilter(e.target.value);
              setTablePage(1);
            }}
            aria-label="Filter by ward"
            className="px-2.5 py-1.5 rounded-xl bg-[#F4F7FB] border border-[#E6EBF2] text-xs font-semibold text-[#1B2437]"
          >
            <option value="all">All Wards</option>
            {uniqueWards.map((w) => (
              <option key={w} value={w}>{w}</option>
            ))}
          </select>

          <input
            type="date"
            value={dateFrom}
            onChange={(e) => {
              setDateFrom(e.target.value);
              setTablePage(1);
            }}
            aria-label="From date"
            className="px-2.5 py-1.5 rounded-xl bg-[#F4F7FB] border border-[#E6EBF2] text-xs text-[#1B2437]"
          />
          <input
            type="date"
            value={dateTo}
            onChange={(e) => {
              setDateTo(e.target.value);
              setTablePage(1);
            }}
            aria-label="To date"
            className="px-2.5 py-1.5 rounded-xl bg-[#F4F7FB] border border-[#E6EBF2] text-xs text-[#1B2437]"
          />

          <button
            type="button"
            onClick={exportCsv}
            className="px-3 py-1.5 rounded-xl bg-[#0B4FD8] hover:bg-[#0B3FA8] text-white text-xs font-semibold flex items-center space-x-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            <span>CSV</span>
          </button>
        </div>
      </div>

      {paginatedTable.length === 0 ? (
        <EmptyState title="No complaints match these filters" description="Try clearing your search or date filters." />
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#E6EBF2] text-[11px] font-bold text-[#7A869A] uppercase">
                  <th className="py-3 pr-3">ID</th>
                  <th className="py-3 pr-3">Citizen</th>
                  <th className="py-3 pr-3">Category</th>
                  <th className="py-3 pr-3">Location/Ward</th>
                  <th className="py-3 pr-3">
                    <button type="button" onClick={() => toggleSort('date')} className="inline-flex items-center space-x-1 hover:text-[#0B4FD8]">
                      <span>Date</span>
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="py-3 pr-3">
                    <button type="button" onClick={() => toggleSort('priority')} className="inline-flex items-center space-x-1 hover:text-[#0B4FD8]">
                      <span>Priority</span>
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="py-3 pr-3">
                    <button type="button" onClick={() => toggleSort('status')} className="inline-flex items-center space-x-1 hover:text-[#0B4FD8]">
                      <span>Status</span>
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="py-3 pr-3">Assigned To</th>
                  <th className="py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6EBF2]">
                {paginatedTable.map((item) => {
                  const isHighlighted = selectedMapComplaintId === item._id;
                  return (
                    <tr
                      key={item._id}
                      onClick={() => setSelectedMapComplaintId(item._id)}
                      className={`cursor-pointer transition-colors ${
                        isHighlighted ? 'bg-[#EBF2FF]/70' : 'hover:bg-[#F4F7FB]'
                      }`}
                    >
                      <td className="py-3 pr-3 font-mono font-bold text-[#0B4FD8] whitespace-nowrap">
                        {item.trackingId}
                      </td>
                      <td className="py-3 pr-3 font-medium text-[#1B2437] whitespace-nowrap">
                        {item.citizen?.name || item.reporterName || 'Citizen'}
                      </td>
                      <td className="py-3 pr-3 text-[#526077] max-w-[140px] truncate">{item.category}</td>
                      <td className="py-3 pr-3 text-[#526077] whitespace-nowrap">{item.location?.ward || 'Ward'}</td>
                      <td className="py-3 pr-3 text-[#7A869A] whitespace-nowrap">
                        {item.createdAt ? new Date(item.createdAt).toLocaleDateString() : ''}
                      </td>
                      <td className="py-3 pr-3 capitalize font-semibold text-[#1B2437]">{item.priority}</td>
                      <td className="py-3 pr-3 whitespace-nowrap">
                        <StatusBadge status={item.status} />
                      </td>
                      <td className="py-3 pr-3 text-[#526077] whitespace-nowrap">
                        {item.assignedTo?.name || item.assignedDepartment || 'Unassigned'}
                      </td>
                      <td className="py-3 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                        <div className="inline-flex items-center space-x-1.5">
                          <button
                            type="button"
                            onClick={() => setSelectedComplaint(item)}
                            title="View Timeline"
                            className="p-1.5 rounded-lg bg-[#F4F7FB] hover:bg-[#EBF2FF] text-[#1B2437] hover:text-[#0B4FD8]"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>

                          {PENDING_STATUSES.includes(item.status) && (
                            <select
                              defaultValue=""
                              aria-label="Assign department or worker"
                              onChange={(e) => {
                                const [dept, workerId] = e.target.value.split('|');
                                if (dept) handleAssign(item._id, dept, workerId || undefined, item.priority);
                              }}
                              className="px-2 py-1 rounded-lg bg-[#F4F7FB] border border-[#E6EBF2] text-[11px] font-semibold text-[#1B2437]"
                            >
                              <option value="" disabled>Assign...</option>
                              {departments.map((d) => (
                                <option key={d._id} value={`${d.name}|`}>{d.name}</option>
                              ))}
                              {staff
                                .filter((s) => s.role === 'field_worker')
                                .map((w) => (
                                  <option key={w._id} value={`${w.department || 'General'}|${w._id}`}>
                                    {w.name}
                                  </option>
                                ))}
                            </select>
                          )}

                          <button
                            type="button"
                            onClick={() => {
                              setNoteModalTarget(item);
                              setNoteStatus(item.status);
                              setNoteText('');
                            }}
                            title="Change Status / Add Note"
                            className="p-1.5 rounded-lg bg-[#F4F7FB] hover:bg-[#EBF2FF] text-[#1B2437] hover:text-[#0B4FD8]"
                          >
                            <MessageSquarePlus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between pt-2 text-xs text-[#7A869A]">
            <span>
              Page {tablePage} of {totalTablePages}
            </span>
            <div className="flex items-center space-x-2">
              <button
                type="button"
                disabled={tablePage <= 1}
                onClick={() => setTablePage((p) => Math.max(1, p - 1))}
                className="px-3 py-1 rounded-lg bg-[#F4F7FB] border border-[#E6EBF2] disabled:opacity-40 font-semibold text-[#1B2437]"
              >
                Prev
              </button>
              <button
                type="button"
                disabled={tablePage >= totalTablePages}
                onClick={() => setTablePage((p) => Math.min(totalTablePages, p + 1))}
                className="px-3 py-1 rounded-lg bg-[#F4F7FB] border border-[#E6EBF2] disabled:opacity-40 font-semibold text-[#1B2437]"
              >
                Next
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );

  return (
    <AppShell sidebarProps={sidebarProps} topbarProps={topbarProps}>
      {error && <ErrorState message={error} onRetry={() => loadAllData()} />}

      {activeTab === 'dashboard' && (
        <div className="space-y-5">
          {/* 4 Stat Cards */}
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              <Skeleton className="h-28" />
              <Skeleton className="h-28" />
              <Skeleton className="h-28" />
              <Skeleton className="h-28" />
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              <StatCard
                title="Total Complaints"
                value={stats.total}
                icon={FileText}
                trendPercent={stats.totalTrend}
                onClick={() => openFilteredList('all')}
              />
              <StatCard
                title="Pending"
                value={stats.pending}
                icon={AlertCircle}
                trendPercent={stats.pendingTrend}
                invertTrendColor={true}
                onClick={() => openFilteredList('pending')}
              />
              <StatCard
                title="In Progress"
                value={stats.inProgress}
                icon={Clock}
                trendPercent={stats.inProgressTrend}
                onClick={() => openFilteredList('in_progress')}
              />
              <StatCard
                title="Resolved"
                value={stats.resolved}
                icon={CheckCircle2}
                trendPercent={stats.resolvedTrend}
                onClick={() => openFilteredList('resolved')}
              />
            </div>
          )}

          {/* Central Map + Right Alert Overview */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
            <div className="xl:col-span-8">
              <ComplaintMap
                mode="admin"
                title="Complaints Map Overview"
                complaints={searchedComplaints}
                selectedComplaintId={selectedMapComplaintId}
                onSelect={(c) => setSelectedMapComplaintId(c._id)}
                onViewDetails={(c) => setSelectedComplaint(c)}
                onMarkSolved={(c) => handleStatusChange(c._id, 'verified', 'Marked solved via Map Overview')}
                loading={loading}
                error={error}
                onRetry={() => loadAllData()}
              />
            </div>

            <div className="xl:col-span-4 bg-white rounded-[18px] border border-[#E6EBF2] p-5 shadow-[0_2px_12px_rgba(27,36,55,0.04)] space-y-3.5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-[#1B2437]">Alert Overview</h3>
                <button
                  type="button"
                  onClick={() => loadAllData(true)}
                  className="p-1.5 rounded-lg hover:bg-[#F4F7FB] text-[#7A869A] hover:text-[#0B4FD8]"
                  aria-label="Refresh alerts"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                </button>
              </div>

              {loading ? (
                <div className="space-y-3">
                  <Skeleton className="h-28" />
                  <Skeleton className="h-28" />
                </div>
              ) : alerts.length === 0 ? (
                <EmptyState title="No active alerts" description="All SLA and ward alerts are resolved." />
              ) : (
                <div className="space-y-3">
                  {alerts.map(({ complaint, alertTitle, variant }) => (
                    <AlertCard
                      key={complaint._id}
                      title={alertTitle}
                      subtitle={`${complaint.trackingId} • ${complaint.location?.ward || 'Ward'}`}
                      description={complaint.title}
                      timeAgo={formatTimeAgo(complaint.updatedAt || complaint.createdAt)}
                      variant={variant}
                      actionLabel={PENDING_STATUSES.includes(complaint.status) ? 'Assign' : 'Mark As Solved'}
                      onAction={() => {
                        if (PENDING_STATUSES.includes(complaint.status)) {
                          const defaultDept = departments[0]?.name || 'Roads & Infrastructure';
                          handleAssign(complaint._id, defaultDept, undefined, complaint.priority);
                        } else {
                          handleStatusChange(complaint._id, 'verified', 'Marked solved via Alert Overview');
                        }
                      }}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Bottom Daily Activity Log Carousel */}
          <div className="bg-white rounded-[18px] border border-[#E6EBF2] p-5 shadow-[0_2px_12px_rgba(27,36,55,0.04)] space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#1B2437]">Daily Activity Log</h3>
              <button
                type="button"
                onClick={() => openFilteredList('all')}
                className="text-xs font-semibold text-[#0B4FD8] hover:underline"
              >
                View All
              </button>
            </div>

            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Skeleton className="h-32" />
                <Skeleton className="h-32" />
              </div>
            ) : visibleActivities.length === 0 ? (
              <EmptyState title="No activity yet" description="New citizen reports and updates will appear here." />
            ) : (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {visibleActivities.map((item) => (
                    <ActivityCard
                      key={item._id}
                      title={item.category}
                      subtitle={`${item.trackingId} • ${item.citizen?.name || item.reporterName || 'Citizen'} → ${item.assignedTo?.name || item.assignedDepartment || 'Unassigned'}`}
                      status={item.status}
                      description={item.title}
                      location={`${item.location?.ward || 'Ward'} • ${item.location?.address || 'Site'}`}
                      dateText={
                        item.createdAt
                          ? new Date(item.createdAt).toLocaleString('en-US', {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })
                          : ''
                      }
                      beforePhoto={item.photoUrl || undefined}
                      afterPhoto={item.evidencePhotoUrl || undefined}
                      icon={getCategoryIcon(item.category)}
                      onClick={() => setSelectedComplaint(item)}
                    />
                  ))}
                </div>
                <PaginationDots
                  total={totalActivityPages}
                  activeIndex={activityPage}
                  onChange={setActivityPage}
                />
              </>
            )}
          </div>

          {/* Management Table */}
          {renderManagementTable()}
        </div>
      )}

      {activeTab === 'complaints' && renderManagementTable()}

      {activeTab === 'map' && (
        <ComplaintMap
          mode="admin"
          title="Municipal Ward Map Overview"
          complaints={searchedComplaints}
          selectedComplaintId={selectedMapComplaintId}
          onSelect={(c) => setSelectedMapComplaintId(c._id)}
          onViewDetails={(c) => setSelectedComplaint(c)}
          onMarkSolved={(c) => handleStatusChange(c._id, 'verified', 'Marked solved via Map Overview')}
          heightClass="h-[540px]"
          loading={loading}
          error={error}
          onRetry={() => loadAllData()}
        />
      )}

      {activeTab === 'departments' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="bg-white rounded-[18px] border border-[#E6EBF2] p-6 space-y-4">
            <h3 className="text-sm font-bold text-[#1B2437]">Municipal Departments</h3>
            <form onSubmit={handleAddDepartment} className="grid grid-cols-3 gap-2">
              <input
                type="text"
                required
                placeholder="Dept Name"
                value={newDeptName}
                onChange={(e) => setNewDeptName(e.target.value)}
                className="px-3 py-2 rounded-xl bg-[#F4F7FB] border border-[#E6EBF2] text-xs"
              />
              <input
                type="text"
                required
                placeholder="Code"
                value={newDeptCode}
                onChange={(e) => setNewDeptCode(e.target.value)}
                className="px-3 py-2 rounded-xl bg-[#F4F7FB] border border-[#E6EBF2] text-xs"
              />
              <button type="submit" className="px-3 py-2 rounded-xl bg-[#0B4FD8] text-white text-xs font-semibold">
                Add Dept
              </button>
            </form>
            <div className="divide-y divide-[#E6EBF2]">
              {departments.map((d) => (
                <div key={d._id} className="py-2.5 flex items-center justify-between text-xs">
                  <div>
                    <p className="font-bold text-[#1B2437]">{d.name}</p>
                    <p className="text-[11px] text-[#7A869A]">Code: {d.code}</p>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#F4F7FB] text-[11px] font-semibold text-[#526077]">
                    SLA: {d.slaHours}h
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-[18px] border border-[#E6EBF2] p-6 space-y-4">
            <h3 className="text-sm font-bold text-[#1B2437] flex items-center space-x-2">
              <Key className="w-4 h-4 text-[#0B4FD8]" />
              <span>Teams &amp; Invitations</span>
            </h3>
            <form onSubmit={handleCreateInvitation} className="grid grid-cols-2 gap-2">
              <input
                type="email"
                required
                placeholder="Staff email"
                value={invEmail}
                onChange={(e) => setInvEmail(e.target.value)}
                className="px-3 py-2 rounded-xl bg-[#F4F7FB] border border-[#E6EBF2] text-xs col-span-2"
              />
              <select
                value={invRole}
                onChange={(e) => setInvRole(e.target.value)}
                className="px-3 py-2 rounded-xl bg-[#F4F7FB] border border-[#E6EBF2] text-xs"
              >
                <option value="field_worker">Field Worker</option>
                <option value="supervisor">Supervisor</option>
              </select>
              <button type="submit" className="px-3 py-2 rounded-xl bg-[#0B4FD8] text-white text-xs font-semibold">
                Generate Code
              </button>
            </form>
            {invMsg && (
              <p className="text-xs font-semibold text-[#22A559] bg-[#EAF8F0] px-3 py-2 rounded-xl">{invMsg}</p>
            )}
            <div className="pt-2 border-t border-[#E6EBF2]">
              <p className="text-xs font-bold text-[#1B2437] mb-2 flex items-center space-x-1.5">
                <Users className="w-3.5 h-3.5 text-[#0B4FD8]" />
                <span>Staff Directory ({staff.length})</span>
              </p>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {staff.map((s) => (
                  <div key={s._id} className="p-2.5 rounded-xl bg-[#F4F7FB] flex items-center justify-between text-xs">
                    <div>
                      <p className="font-bold text-[#1B2437]">{s.name}</p>
                      <p className="text-[11px] text-[#7A869A]">{s.department || 'Municipal'}</p>
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-white border border-[#E6EBF2] text-[10px] font-semibold capitalize">
                      {s.role.replace('_', ' ')}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'reports' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="bg-white rounded-[18px] border border-[#E6EBF2] p-6">
            <h3 className="text-sm font-bold text-[#1B2437] mb-4">Ward Hotspot Breakdown</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={overview?.byWard || []}>
                  <XAxis dataKey="_id" tick={{ fontSize: 11, fill: '#7A869A' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#7A869A' }} />
                  <Tooltip />
                  <Bar dataKey="total" name="Total" fill="#0B4FD8" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="resolved" name="Resolved" fill="#22A559" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white rounded-[18px] border border-[#E6EBF2] p-6">
            <h3 className="text-sm font-bold text-[#1B2437] mb-4">Complaints by Category</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={overview?.byCategory || []}
                    dataKey="count"
                    nameKey="_id"
                    cx="50%"
                    cy="50%"
                    outerRadius={85}
                    label={({ _id }) => _id?.split(' ')[0]}
                  >
                    {(overview?.byCategory || []).map((_, idx) => (
                      <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'calendar' && (
        <div className="bg-white rounded-[18px] border border-[#E6EBF2] p-6 space-y-3">
          <h3 className="text-sm font-bold text-[#1B2437]">Municipal Audit &amp; Activity Log</h3>
          {auditLogs.length === 0 ? (
            <EmptyState title="No audit logs yet" description="Administrative actions will be recorded here." />
          ) : (
            <div className="divide-y divide-[#E6EBF2]">
              {auditLogs.slice(0, 25).map((log) => (
                <div key={log._id} className="py-2.5 flex items-center justify-between text-xs">
                  <div>
                    <p className="font-bold text-[#1B2437]">{log.action}</p>
                    <p className="text-[11px] text-[#7A869A]">{log.details || log.actorName}</p>
                  </div>
                  <span className="text-[11px] text-[#7A869A]">
                    {log.timestamp ? new Date(log.timestamp).toLocaleString() : ''}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Timeline Detail Modal */}
      {selectedComplaint && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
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

      {/* Change Status & Resolution Note Modal */}
      {noteModalTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="relative w-full max-w-md bg-white rounded-3xl p-6 text-[#1B2437] shadow-2xl">
            <button
              type="button"
              onClick={() => setNoteModalTarget(null)}
              aria-label="Close modal"
              className="absolute top-4 right-4 text-[#7A869A] hover:text-[#1B2437]"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-base font-bold mb-1">Update Status &amp; Resolution Note</h3>
            <p className="text-xs text-[#7A869A] mb-4">{noteModalTarget.trackingId} • {noteModalTarget.title}</p>

            <form onSubmit={handleNoteSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Status</label>
                <select
                  value={noteStatus}
                  onChange={(e) => setNoteStatus(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#F4F7FB] border border-[#E6EBF2] text-xs font-semibold"
                >
                  <option value="under_review">Under Review</option>
                  <option value="assigned">Assigned</option>
                  <option value="in_progress">In Progress</option>
                  <option value="resolved">Resolved</option>
                  <option value="verified">Verified (+30 pts)</option>
                  <option value="rejected">Rejected</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Resolution / Audit Note</label>
                <textarea
                  rows={3}
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  placeholder="Add municipal note or resolution summary..."
                  className="w-full px-3 py-2 rounded-xl bg-[#F4F7FB] border border-[#E6EBF2] text-xs"
                />
              </div>
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-[#0B4FD8] hover:bg-[#0B3FA8] text-white text-xs font-bold"
              >
                Save Status Update
              </button>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
