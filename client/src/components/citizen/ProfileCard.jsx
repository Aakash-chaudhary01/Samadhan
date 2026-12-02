import React from 'react';
import { X } from 'lucide-react';

/**
 * Top teal profile card inside the Citizen Dashboard sidebar.
 */
export default function ProfileCard({ user, mobileOpen, onCloseMobile }) {
  return (
    <div className="bg-[#0B4F6C] px-5 pt-7 pb-6 text-center relative">
      {mobileOpen && (
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="md:hidden absolute top-3 right-3 p-1.5 rounded-full bg-white/15 text-white hover:bg-white/25 focus:outline-none focus:ring-2 focus:ring-white"
        >
          <X className="w-4 h-4" />
        </button>
      )}

      <div className="w-16 h-16 mx-auto rounded-full p-1 bg-gradient-to-tr from-[#F4B655] via-teal-200 to-white shadow-lg">
        <div className="w-full h-full rounded-full bg-[#23284A] flex items-center justify-center text-xl font-black text-white">
          {user?.name?.charAt(0)?.toUpperCase() || 'C'}
        </div>
      </div>

      <h2 className="mt-3 text-sm font-bold text-white tracking-wide truncate md:hidden lg:block">
        {user?.name || 'Citizen User'}
      </h2>
      <p className="text-[11px] text-teal-100/85 truncate mt-0.5 md:hidden lg:block">
        {user?.email || 'citizen@samadhan.in'}
      </p>
    </div>
  );
}
