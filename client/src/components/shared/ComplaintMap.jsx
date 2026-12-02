import React, { useState, useMemo, useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Circle, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import {
  MapPin,
  Calendar,
  TrendingUp,
  Eye,
  CheckCircle2,
  Info,
  Crosshair,
  Plus,
  Minus,
  Flame,
} from 'lucide-react';
import { StatusBadge, Skeleton, ErrorState } from './DashboardDesignSystem';

const PENDING_STATUSES = ['submitted', 'under_review'];
const IN_PROGRESS_STATUSES = ['assigned', 'in_progress'];
const RESOLVED_STATUSES = ['resolved', 'verified', 'closed'];

function getPinColor(status) {
  if (RESOLVED_STATUSES.includes(status)) return '#22A559'; // Green
  if (IN_PROGRESS_STATUSES.includes(status)) return '#F4B655'; // Amber
  return '#E5484D'; // Red for Pending / Rejected
}

function getProgressPercent(status) {
  if (RESOLVED_STATUSES.includes(status)) return 100;
  if (IN_PROGRESS_STATUSES.includes(status)) return 60;
  if (status === 'rejected') return 100;
  return 25;
}

function createPinIcon(complaint, isSelected) {
  const color = getPinColor(complaint.status);
  const shortCat = (complaint.category || 'Issue').split(' ')[0];
  const shortId = (complaint.trackingId || '').slice(-4);
  const halo = isSelected
    ? `<span style="position:absolute;inset:-6px;border-radius:9999px;background:${color};opacity:0.35;animation:ping 1.4s cubic-bezier(0,0,0.2,1) infinite;"></span>`
    : '';
  const chip = isSelected
    ? `<div style="position:absolute;left:22px;top:-8px;white-space:nowrap;background:#0B4FD8;color:#fff;font-size:10px;font-weight:700;padding:3px 8px;border-radius:8px;box-shadow:0 4px 12px rgba(11,79,216,0.35);">${shortCat} • ${shortId}</div>`
    : `<div style="position:absolute;left:18px;top:-6px;white-space:nowrap;background:rgba(255,255,255,0.95);color:#1B2437;border:1px solid #E6EBF2;font-size:9px;font-weight:600;padding:2px 6px;border-radius:6px;box-shadow:0 2px 6px rgba(27,36,55,0.12);">${shortCat} ${shortId}</div>`;

  return L.divIcon({
    className: 'samadhan-complaint-pin',
    html: `<div style="position:relative;width:16px;height:16px;">
      ${halo}
      <div style="position:relative;background:${color};width:16px;height:16px;border-radius:9999px;border:3px solid #ffffff;box-shadow:0 2px 8px rgba(27,36,55,0.35);"></div>
      ${chip}
    </div>`,
    iconSize: [16, 16],
    iconAnchor: [8, 8],
  });
}

function createClusterIcon(count) {
  return L.divIcon({
    className: 'samadhan-cluster-pin',
    html: `<div style="background:#0B4FD8;color:#fff;width:30px;height:30px;border-radius:9999px;border:3px solid #fff;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:800;box-shadow:0 3px 10px rgba(11,79,216,0.4);">${count}</div>`,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
  });
}

function MapController({ boundsPoints, flyTarget, onZoomChange, mapRef }) {
  const map = useMap();
  const hasFitted = useRef(false);

  useEffect(() => {
    mapRef.current = map;
  }, [map, mapRef]);

  useMapEvents({
    zoomend: () => onZoomChange(map.getZoom()),
  });

  useEffect(() => {
    if (!hasFitted.current && boundsPoints.length > 0) {
      if (boundsPoints.length === 1) {
        map.setView(boundsPoints[0], 14);
      } else {
        map.fitBounds(boundsPoints, { padding: [40, 40], maxZoom: 14 });
      }
      hasFitted.current = true;
    }
  }, [boundsPoints, map]);

  useEffect(() => {
    if (flyTarget) {
      map.flyTo(flyTarget, Math.max(map.getZoom(), 14), { duration: 0.6 });
    }
  }, [flyTarget, map]);

  return null;
}

/**
 * Reusable Interactive Map Overview (<ComplaintMap />)
 * Supports mode="citizen" | "admin"
 */
export default function ComplaintMap({
  mode = 'citizen',
  title = 'Complaints Map Overview',
  complaints = [],
  selectedComplaintId = null,
  onSelect,
  onViewDetails,
  onMarkSolved,
  heightClass = 'h-[360px]',
  loading = false,
  error = '',
  onRetry,
}) {
  const [statusFilter, setStatusFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [internalSelectedId, setInternalSelectedId] = useState(null);
  const [zoom, setZoom] = useState(12);
  const [showHeatmap, setShowHeatmap] = useState(false);
  const mapRef = useRef(null);

  const effectiveSelectedId = selectedComplaintId || internalSelectedId;

  const { validGeo, missingCoordsCount } = useMemo(() => {
    const valid = [];
    let missing = 0;
    complaints.forEach((c) => {
      if (typeof c.location?.latitude === 'number' && typeof c.location?.longitude === 'number') {
        valid.push(c);
      } else {
        missing += 1;
      }
    });
    return { validGeo: valid, missingCoordsCount: missing };
  }, [complaints]);

  const categories = useMemo(() => {
    return Array.from(new Set(validGeo.map((c) => c.category).filter(Boolean)));
  }, [validGeo]);

  const filtered = useMemo(() => {
    return validGeo.filter((c) => {
      if (statusFilter === 'pending' && !PENDING_STATUSES.includes(c.status)) return false;
      if (statusFilter === 'in_progress' && !IN_PROGRESS_STATUSES.includes(c.status)) return false;
      if (statusFilter === 'resolved' && !RESOLVED_STATUSES.includes(c.status)) return false;
      if (categoryFilter !== 'all' && c.category !== categoryFilter) return false;
      return true;
    });
  }, [validGeo, statusFilter, categoryFilter]);

  // Lightweight grid clustering when zoomed out (zoom <= 11)
  const displayItems = useMemo(() => {
    if (zoom > 11 || filtered.length <= 8) {
      return filtered.map((c) => ({ type: 'single', complaint: c }));
    }
    const cellSize = 0.025;
    const grid = new Map();
    filtered.forEach((c) => {
      const gx = Math.floor(c.location.latitude / cellSize);
      const gy = Math.floor(c.location.longitude / cellSize);
      const key = `${gx}:${gy}`;
      if (!grid.has(key)) grid.set(key, []);
      grid.get(key).push(c);
    });
    const out = [];
    grid.forEach((group, key) => {
      if (group.length === 1) {
        out.push({ type: 'single', complaint: group[0] });
      } else {
        const lat = group.reduce((s, x) => s + x.location.latitude, 0) / group.length;
        const lng = group.reduce((s, x) => s + x.location.longitude, 0) / group.length;
        out.push({ type: 'cluster', id: key, lat, lng, items: group });
      }
    });
    return out;
  }, [filtered, zoom]);

  const activeComplaint = useMemo(() => {
    if (filtered.length === 0) return null;
    return filtered.find((c) => c._id === effectiveSelectedId) || filtered[0];
  }, [filtered, effectiveSelectedId]);

  const boundsPoints = useMemo(() => {
    return filtered.map((c) => [c.location.latitude, c.location.longitude]);
  }, [filtered]);

  const flyTarget = useMemo(() => {
    if (!selectedComplaintId) return null;
    const found = filtered.find((c) => c._id === selectedComplaintId);
    return found ? [found.location.latitude, found.location.longitude] : null;
  }, [selectedComplaintId, filtered]);

  const handlePinClick = (complaint) => {
    setInternalSelectedId(complaint._id);
    if (onSelect) onSelect(complaint);
  };

  const handleLocateMe = () => {
    if (!navigator.geolocation || !mapRef.current) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        mapRef.current.flyTo([pos.coords.latitude, pos.coords.longitude], 14, { duration: 0.6 });
      },
      () => {
        // Ignore permission denial gracefully
      }
    );
  };

  if (error) {
    return <ErrorState message={error} onRetry={onRetry} />;
  }

  return (
    <div className="bg-white rounded-[18px] border border-[#E6EBF2] p-5 shadow-[0_2px_12px_rgba(27,36,55,0.04)] space-y-3.5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center space-x-2">
          <h3 className="text-sm font-bold text-[#1B2437]">{title}</h3>
          <Info className="w-3.5 h-3.5 text-[#7A869A]" />
          {missingCoordsCount > 0 && (
            <span className="text-[10px] font-medium text-[#7A869A] bg-[#F4F7FB] px-2 py-0.5 rounded-full border border-[#E6EBF2]">
              {missingCoordsCount} without location
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { key: 'all', label: 'All' },
            { key: 'pending', label: 'Pending' },
            { key: 'in_progress', label: 'In Progress' },
            { key: 'resolved', label: 'Resolved' },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setStatusFilter(tab.key)}
              className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors ${
                statusFilter === tab.key
                  ? 'bg-[#0B4FD8] text-white'
                  : 'bg-[#F4F7FB] text-[#526077] hover:bg-[#E6EBF2]'
              }`}
            >
              {tab.label}
            </button>
          ))}

          {categories.length > 1 && (
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label="Filter map by category"
              className="px-2.5 py-1 rounded-full bg-[#F4F7FB] border border-[#E6EBF2] text-[11px] font-semibold text-[#526077] focus:outline-none focus:border-[#0B4FD8]"
            >
              <option value="all">All Categories</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          )}

          {mode === 'admin' && (
            <button
              type="button"
              onClick={() => setShowHeatmap((v) => !v)}
              className={`px-2.5 py-1 rounded-full text-[11px] font-semibold flex items-center space-x-1 transition-colors ${
                showHeatmap
                  ? 'bg-[#E5484D] text-white'
                  : 'bg-[#F4F7FB] text-[#526077] hover:bg-[#E6EBF2]'
              }`}
            >
              <Flame className="w-3 h-3" />
              <span>Heatmap</span>
            </button>
          )}
        </div>
      </div>

      {/* Explicit Height Container (prevents layout shift) */}
      <div className={`relative w-full ${heightClass} rounded-[16px] overflow-hidden border border-[#E6EBF2]`}>
        {loading ? (
          <Skeleton className="h-full w-full" />
        ) : (
          <MapContainer
            center={[28.6139, 77.2090]}
            zoom={12}
            scrollWheelZoom={false}
            zoomControl={false}
            className="h-full w-full z-10"
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <MapController
              boundsPoints={boundsPoints}
              flyTarget={flyTarget}
              onZoomChange={setZoom}
              mapRef={mapRef}
            />

            {showHeatmap &&
              filtered.map((c) => (
                <Circle
                  key={`heat-${c._id}`}
                  center={[c.location.latitude, c.location.longitude]}
                  radius={350}
                  pathOptions={{
                    color: '#E5484D',
                    fillColor: '#E5484D',
                    fillOpacity: 0.22,
                    weight: 0,
                  }}
                />
              ))}

            {displayItems.map((item) => {
              if (item.type === 'cluster') {
                return (
                  <Marker
                    key={`cluster-${item.id}`}
                    position={[item.lat, item.lng]}
                    icon={createClusterIcon(item.items.length)}
                    eventHandlers={{
                      click: () => {
                        if (mapRef.current) {
                          mapRef.current.flyTo([item.lat, item.lng], 13, { duration: 0.5 });
                        }
                      },
                    }}
                  />
                );
              }

              const comp = item.complaint;
              return (
                <Marker
                  key={comp._id}
                  position={[comp.location.latitude, comp.location.longitude]}
                  icon={createPinIcon(comp, activeComplaint?._id === comp._id)}
                  eventHandlers={{
                    click: () => handlePinClick(comp),
                  }}
                />
              );
            })}
          </MapContainer>
        )}

        {/* Custom Zoom & Locate-Me Controls */}
        <div className="absolute top-3 left-3 z-20 flex flex-col space-y-1.5">
          <button
            type="button"
            onClick={() => mapRef.current && mapRef.current.zoomIn()}
            aria-label="Zoom in"
            className="w-8 h-8 rounded-xl bg-white/95 border border-[#E6EBF2] shadow-md flex items-center justify-center text-[#1B2437] hover:text-[#0B4FD8]"
          >
            <Plus className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => mapRef.current && mapRef.current.zoomOut()}
            aria-label="Zoom out"
            className="w-8 h-8 rounded-xl bg-white/95 border border-[#E6EBF2] shadow-md flex items-center justify-center text-[#1B2437] hover:text-[#0B4FD8]"
          >
            <Minus className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleLocateMe}
            aria-label="Locate me"
            className="w-8 h-8 rounded-xl bg-white/95 border border-[#E6EBF2] shadow-md flex items-center justify-center text-[#1B2437] hover:text-[#0B4FD8]"
          >
            <Crosshair className="w-4 h-4" />
          </button>
        </div>

        {/* Floating Details Card */}
        {!loading && activeComplaint ? (
          <div className="hidden sm:flex flex-col justify-between absolute top-3 right-3 bottom-3 w-64 z-20 bg-white/95 backdrop-blur-md rounded-[16px] border border-[#E6EBF2] p-4 shadow-xl">
            <div className="space-y-2 overflow-hidden">
              <div className="flex items-start justify-between gap-2">
                <h4 className="text-xs font-bold text-[#1B2437] line-clamp-2">
                  {activeComplaint.title}
                </h4>
                {activeComplaint.photoUrl && (
                  <img
                    src={activeComplaint.photoUrl}
                    alt="Issue"
                    className="w-10 h-10 rounded-lg object-cover border border-[#E6EBF2] shrink-0"
                  />
                )}
              </div>

              <div className="flex items-center justify-between gap-1">
                <span className="font-mono text-[10px] font-semibold text-[#0B4FD8]">
                  {activeComplaint.trackingId}
                </span>
                <StatusBadge status={activeComplaint.status} />
              </div>

              <div className="pt-1 space-y-1 text-[11px] text-[#526077]">
                <div className="flex items-center space-x-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#0B4FD8] shrink-0" />
                  <span className="truncate">
                    {activeComplaint.location?.ward || 'Ward'} • {activeComplaint.location?.address || 'Site'}
                  </span>
                </div>
                <div className="flex items-center space-x-1.5">
                  <Calendar className="w-3.5 h-3.5 text-[#7A869A] shrink-0" />
                  <span className="truncate">
                    {activeComplaint.createdAt
                      ? new Date(activeComplaint.createdAt).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                        })
                      : 'Recent'}
                    {RESOLVED_STATUSES.includes(activeComplaint.status) && activeComplaint.updatedAt
                      ? ` → ${new Date(activeComplaint.updatedAt).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                        })}`
                      : ''}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[10px] pt-0.5">
                  <span className="font-semibold text-[#7A869A] truncate">{activeComplaint.category}</span>
                  <span className="font-bold uppercase text-[#1B2437]">{activeComplaint.priority}</span>
                </div>
                <div className="flex items-center space-x-1.5">
                  <TrendingUp className="w-3.5 h-3.5 text-[#22A559] shrink-0" />
                  <span>Progress: {getProgressPercent(activeComplaint.status)}% Complete</span>
                </div>
              </div>
            </div>

            <div className="pt-2.5 space-y-1.5 border-t border-[#E6EBF2]">
              <button
                type="button"
                onClick={() => onViewDetails && onViewDetails(activeComplaint)}
                className="w-full py-2 rounded-xl bg-[#F4F7FB] hover:bg-[#EBF2FF] hover:text-[#0B4FD8] text-[#1B2437] text-xs font-semibold flex items-center justify-center space-x-1.5 transition-colors"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>View Details</span>
              </button>

              {mode === 'admin' &&
                onMarkSolved &&
                !RESOLVED_STATUSES.includes(activeComplaint.status) && (
                  <button
                    type="button"
                    onClick={() => onMarkSolved(activeComplaint)}
                    className="w-full py-1.5 rounded-xl bg-[#22A559] hover:bg-[#1C8547] text-white text-[11px] font-semibold flex items-center justify-center space-x-1 transition-colors"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Mark As Solved</span>
                  </button>
                )}
            </div>
          </div>
        ) : (
          !loading && (
            <div className="absolute inset-x-4 bottom-4 z-20 bg-white/95 rounded-xl p-3 text-center text-xs text-[#7A869A] border border-[#E6EBF2]">
              No geo-tagged complaints match this filter.
            </div>
          )
        )}
      </div>
    </div>
  );
}
