import { useState } from 'react';
import { MapPin, Ruler, Search, ShieldCheck, ShoppingBag, User, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { Department } from '../types/store';

const TOP_NAV_DEPARTMENTS: Exclude<Department, 'All'>[] = [
  'Women',
  'Men',
  'Sports',
  'Home',
  'Tech',
];

interface HeaderProps {
  onFocusSearch: () => void;
}

export function Header({ onFocusSearch }: HeaderProps) {
  const {
    filters,
    setFilters,
    resetFilters,
    bagTotals,
    user,
    setBagOpen,
    setFitFinderOpen,
    setAccountOpen,
    setHubsOpen,
    isAdmin,
    setAdminOpen,
  } = useStore();
  const [bannerVisible, setBannerVisible] = useState(true);

  const handleSelectDepartment = (dept: Department) => {
    setFilters((prev) => ({
      ...prev,
      department: dept,
      brand: 'All',
    }));
    const catalogEl = document.getElementById('catalog-section');
    if (catalogEl) {
      catalogEl.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="sticky top-0 z-40 bg-[#FAFAFA]/95 backdrop-blur-sm border-b border-black/10">
      {bannerVisible && (
        <div className="bg-[#111113] text-[#FAFAFA] text-xs px-4 py-2 flex items-center justify-between gap-4">
          <div className="max-w-7xl mx-auto w-full flex items-center justify-center gap-3">
            <p className="truncate">
              Free express delivery &amp; hub pickup across Nigeria on orders
              over <span className="font-mono-tabular font-semibold">₦75,000</span>
            </p>
            <button
              type="button"
              onClick={() => setHubsOpen(true)}
              className="underline underline-offset-2 text-[#FF4D1C] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Pickup Hubs
            </button>
          </div>
          <button
            type="button"
            onClick={() => setBannerVisible(false)}
            aria-label="Dismiss delivery banner"
            className="text-zinc-400 hover:text-white p-1 shrink-0 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <header className="max-w-7xl mx-auto px-3 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-3 lg:gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            resetFilters();
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#111113] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#FF4D1C] rounded-sm"
        >
          Blaze Store
        </a>

        {/* Zone 2: 5 concise single-line navigation links */}
        <nav
          aria-label="Primary departments"
          className="hidden lg:flex items-center gap-7 text-sm font-medium text-[#52525B]"
        >
          {TOP_NAV_DEPARTMENTS.map((dept) => {
            const active = filters.department === dept;
            return (
              <button
                key={dept}
                type="button"
                onClick={() => handleSelectDepartment(dept)}
                className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'border-[#FF4D1C] text-[#111113] font-semibold'
                    : 'border-transparent hover:text-[#111113] hover:border-black/20'
                }`}
              >
                {dept}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Action Controls & Primary Bag CTA */}
        <div className="flex items-center gap-1 sm:gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onFocusSearch}
            aria-label="Search catalog"
            className="h-9 sm:h-10 px-2 sm:px-3 inline-flex items-center gap-1.5 text-sm font-medium text-[#111113] hover:bg-black/5 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Search className="w-4 h-4" />
            <span className="hidden md:inline">Search</span>
          </button>

          <button
            type="button"
            onClick={() => setFitFinderOpen(true)}
            aria-label="Open Fit and Size Finder"
            className="h-9 sm:h-10 px-2 sm:px-3 inline-flex items-center gap-1.5 text-sm font-medium text-[#111113] hover:bg-black/5 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Ruler className="w-4 h-4" />
            <span className="hidden sm:inline">Fit Finder</span>
          </button>

          <button
            type="button"
            onClick={() => setHubsOpen(true)}
            aria-label="View Nigerian pickup hubs"
            className="hidden xl:inline-flex h-10 px-2.5 items-center gap-1.5 text-sm font-medium text-[#111113] hover:bg-black/5 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <MapPin className="w-4 h-4" />
            <span>Hubs</span>
          </button>

          {isAdmin && (
            <button
              type="button"
              onClick={() => setAdminOpen(true)}
              aria-label="Open Blaze Admin Studio"
              className="h-9 sm:h-10 px-2.5 sm:px-3 inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold bg-[#111113] text-[#FF8566] border border-[#FF4D1C]/40 rounded-lg hover:bg-[#FF4D1C] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
            >
              <ShieldCheck className="w-4 h-4 text-[#FF4D1C] group-hover:text-white" />
              <span className="hidden sm:inline">Admin</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setAccountOpen(true)}
            aria-label={user ? 'Open customer account' : 'Sign in to account'}
            className="h-9 sm:h-10 px-2 sm:px-3 inline-flex items-center gap-1.5 text-sm font-medium text-[#111113] hover:bg-black/5 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <User className="w-4 h-4" />
            <span className="hidden sm:inline">
              {user ? user.displayName?.split(' ')[0] || 'Account' : 'Account'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setBagOpen(true)}
            aria-label={`Open shopping bag with ${bagTotals.itemCount} items`}
            className="h-9 sm:h-10 px-3 sm:px-4 inline-flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm font-semibold bg-[#FF4D1C] text-white rounded-lg hover:bg-[#E03E10] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Bag</span>
            <span className="font-mono-tabular text-xs bg-black/20 px-1.5 py-0.5 rounded">
              {bagTotals.itemCount}
            </span>
          </button>
        </div>
      </header>
    </div>
  );
}
