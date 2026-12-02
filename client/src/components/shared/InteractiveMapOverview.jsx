import React, { useState, useMemo, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, useMap } from 'react-leaflet';
import L from 'leaflet';
import { MapPin, Calendar, TrendingUp, Eye, CheckCircle2, Info } from 'lucide-react';
import { StatusBadge } from './DashboardDesignSystem';

const STATUS_COLOR = {
  submitted: '#F4B655',
  under_review: '#F4B655',
  assigned: '#0B4FD8',
  in_progress: '#0B4FD8',
  resolved: '#22A559',
  verified: '#22A559',
  closed: '#22A559',
  rejected: '#E5484D',
};

function createPinIcon(status, isSelected) {
  const color = STATUS_COLOR[status] || '#0B4FD8';
  const size = isSelected ? 20 : 14;
  return L.divIcon({
    className: 'samadhan-map-pin',
    html: `<div style="background:${color};width:${size}px;height:${size}px;border-radius:9999px;border:3px solid #ffffff;box-shadow:0 2px 10px rgba(27,36,55,0.35);"></div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

function getProgressPercent(status) {
  if (['resolved', 'verified', 'closed'].includes(status)) return 100;
  if (['assigned', 'in_progress'].includes(status)) return 60;
  if (status === 'rejected') return 100;
  return 25;
}

function MapCenterUpdater({ center }) {
  const map = useMap();
  useEffect(() => {
    if (center && Array.isArray(center)) {
      map.setView(center, map.getZoom(), { animate: true });
    }
  }, [center, map]);
  return null;
}

/**
 * Shared Interactive Map Overview (Leaflet + OpenStreetMap)
 * Used in both Citizen Dashboard (own complaints) and Municipal Admin Dashboard (all complaints).
 */
export default function InteractiveMapOverview({
  title = 'Complaints Map Overview',
  complaints = [],
  onViewDetails,
  onMarkSolved,
  isAdmin = false,
  heightClass = 'h-[320px]',
}) {
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedId, setSelectedId] = useState(null);

  const geoComplaints = useMemo(() => {
    return complaints.filter((c) => {
      const hasCoords =
        typeof c.location?.latitude === 'number' &&
        typeof c.location?.longitude === 'number';
      if (!hasCoords) return false;
      if (statusFilter === 'all') return true;
      if (statusFilter === 'pending') return ['submitted', 'under_review'].includes(c.status);
      if (statusFilter === 'in_progress') return ['assigned', 'in_progress'].includes(c.status);
      if (statusFilter === 'resolved') return ['resolved', 'verified', 'closed'].includes(c.status);
      return true;
    });
  }, [complaints, statusFilter]);

  const activeComplaint = useMemo(() => {
    if (geoComplaints.length === 0) return null;
    return geoComplaints.find((c) => c._id === selectedId) || geoComplaints[0];
  }, [geoComplaints, selectedId]);

  const mapCenter = useMemo(() => {
    if (activeComplaint) {
      return [activeComplaint.location.latitude, activeComplaint.location.longitude];
    }
    return [28.6139, 77.2090]; // Delhi NCR default
  }, [activeComplaint]);

  return (
    <div className="bg-white rounded-[18px] border border-[#E6EBF2] p-5 shadow-[0_2px_12px_rgba(27,36,55,0.04)]">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center space-x-2">
          <h3 className="text-sm font-bold text-[#1B2437]">{title}</h3>
          <Info className="w-3.5 h-3.5 text-[#7A869A]" />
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
        </div>
      </div>

      {/* Map + Floating Details Card */}
      <div className={`relative w-full ${heightClass} rounded-[16px] overflow-hidden border border-[#E6EBF2]`}>
        <MapContainer
          center={mapCenter}
          zoom={12}
          scrollWheelZoom={false}
          className="h-full w-full z-10"
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <MapCenterUpdater center={mapCenter} />

          {geoComplaints.map((comp) => (
            <Marker
              key={comp._id}
              position={[comp.location.latitude, comp.location.longitude]}
              icon={createPinIcon(comp.status, activeComplaint?._id === comp._id)}
              eventHandlers={{
                click: () => setSelectedId(comp._id),
              }}
            />
          ))}
        </MapContainer>

        {/* Floating Details Card (matching reference image) */}
        {activeComplaint ? (
          <div className="hidden sm:flex flex-col justify-between absolute top-3 right-3 bottom-3 w-64 z-20 bg-white/95 backdrop-blur-md rounded-[16px] border border-[#E6EBF2] p-4 shadow-xl">
            <div className="space-y-2.5 overflow-hidden">
              <div className="flex items-start justify-between gap-2">
                <h4 className="text-xs font-bold text-[#1B2437] line-clamp-2">
                  {activeComplaint.title}
                </h4>
              </div>

              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] font-semibold text-[#0B4FD8]">
                  {activeComplaint.trackingId}
                </span>
                <StatusBadge status={activeComplaint.status} />
              </div>

              <div className="pt-1 space-y-1.5 text-[11px] text-[#526077]">
                <div className="flex items-center space-x-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#0B4FD8] shrink-0" />
                  <span className="truncate">
                    {activeComplaint.location?.ward || 'Ward'} • {activeComplaint.location?.address || 'Site'}
                  </span>
                </div>
                <div className="flex items-center space-x-1.5">
                  <Calendar className="w-3.5 h-3.5 text-[#7A869A] shrink-0" />
                  <span>
                    {activeComplaint.createdAt
                      ? new Date(activeComplaint.createdAt).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })
                      : 'Recent'}
                  </span>
                </div>
                <div className="flex items-center space-x-1.5">
                  <TrendingUp className="w-3.5 h-3.5 text-[#22A559] shrink-0" />
                  <span>Progress: {getProgressPercent(activeComplaint.status)}% Complete</span>
                </div>
              </div>
            </div>

            <div className="pt-3 space-y-1.5 border-t border-[#E6EBF2]">
              <button
                type="button"
                onClick={() => onViewDetails && onViewDetails(activeComplaint)}
                className="w-full py-2 rounded-xl bg-[#F4F7FB] hover:bg-[#EBF2FF] hover:text-[#0B4FD8] text-[#1B2437] text-xs font-semibold flex items-center justify-center space-x-1.5 transition-colors"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>View Details</span>
              </button>

              {isAdmin && onMarkSolved && !['resolved', 'verified', 'closed'].includes(activeComplaint.status) && (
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
          <div className="absolute inset-x-4 bottom-4 z-20 bg-white/95 rounded-xl p-3 text-center text-xs text-[#7A869A] border border-[#E6EBF2]">
            No geo-tagged complaints match this filter.
          </div>
        )}
      </div>
    </div>
  );
}
