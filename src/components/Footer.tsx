import { DEPARTMENTS } from '../data/catalog';
import { useStore } from '../context/StoreContext';
import { Department } from '../types/store';

export function Footer() {
  const {
    setFilters,
    setFitFinderOpen,
    setHubsOpen,
    setAccountOpen,
    setAdminOpen,
  } = useStore();

  const jumpToDept = (dept: Department) => {
    setFilters((prev) => ({ ...prev, department: dept, brand: 'All' }));
    const el = document.getElementById('catalog-section');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <footer className="bg-[#111113] text-[#FAFAFA] border-t border-black/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-12 gap-8">
        <div className="md:col-span-5 space-y-3">
          <p className="font-display text-xl font-bold tracking-tight">
            Blaze Store
          </p>
          <p className="text-sm text-zinc-400 leading-relaxed max-w-sm">
            A modern multi-brand retail flagship curated for Nigeria — uniting
            apparel, sneakers, home living, beauty, jewellery, and workspace
            hardware in Naira (₦).
          </p>
        </div>

        <div className="md:col-span-4 space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
            Departments
          </p>
          <div className="grid grid-cols-2 gap-2 text-sm text-zinc-300">
            {DEPARTMENTS.map((dept) => (
              <button
                key={dept}
                type="button"
                onClick={() => jumpToDept(dept)}
                className="text-left hover:text-[#FF4D1C] transition-colors cursor-pointer"
              >
                {dept}
              </button>
            ))}
          </div>
        </div>

        <div className="md:col-span-3 space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
            Customer Services
          </p>
          <div className="flex flex-col gap-2 text-sm text-zinc-300 items-start">
            <button
              type="button"
              onClick={() => setFitFinderOpen(true)}
              className="hover:text-[#FF4D1C] transition-colors cursor-pointer"
            >
              Fit &amp; Size Finder
            </button>
            <button
              type="button"
              onClick={() => setHubsOpen(true)}
              className="hover:text-[#FF4D1C] transition-colors cursor-pointer"
            >
              Nigeria Pickup Hubs
            </button>
            <button
              type="button"
              onClick={() => setAccountOpen(true)}
              className="hover:text-[#FF4D1C] transition-colors cursor-pointer"
            >
              Account &amp; Order History
            </button>
            <button
              type="button"
              onClick={() => setAdminOpen(true)}
              className="hover:text-[#FF4D1C] text-zinc-500 transition-colors cursor-pointer text-xs"
            >
              Admin Access
            </button>
          </div>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-zinc-400">
          <p>© {new Date().getFullYear()} Blaze Store Retail. All rights reserved.</p>
          <div className="flex items-center gap-4">
            <p>Free express delivery across Nigeria on orders over ₦75,000</p>
            <a
              href="#admin"
              onClick={(e) => {
                e.preventDefault();
                setAdminOpen(true);
              }}
              className="text-zinc-600 hover:text-zinc-400 transition-colors text-[11px]"
            >
              Staff Portal
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
