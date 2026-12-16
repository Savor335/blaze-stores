import { ArrowRight, MapPin, Ruler, ShieldCheck, Truck } from 'lucide-react';
import { HERO_CAMPAIGN_IMAGE } from '../data/catalog';
import { useStore } from '../context/StoreContext';

export function HeroSection() {
  const { setFitFinderOpen, setHubsOpen, setAccountOpen, fitProfile } = useStore();

  const scrollToCatalog = () => {
    const el = document.getElementById('catalog-section');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section id="top" className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 pb-8">
      {/* Split Editorial Hero */}
      <div className="grid grid-cols-1 lg:grid-cols-12 rounded-2xl overflow-hidden bg-[#111113] text-[#FAFAFA] items-stretch border border-black/10">
        <div className="lg:col-span-6 p-8 sm:p-12 lg:p-14 flex flex-col justify-between gap-8">
          <div className="space-y-5">
            <p className="text-xs font-medium tracking-wider uppercase text-[#FF4D1C]">
              Blaze Edit · Multi-Brand Flagship
            </p>
            <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight leading-[1.06] text-balance">
              Curated fashion, footwear &amp; living — built to move.
            </h1>
            <p className="text-base text-zinc-300 leading-relaxed max-w-xl">
              Discover 8 independent apparel, sneaker, audio, beauty, and home
              brands priced transparently in Nigerian Naira (₦), backed by smart
              sizing and nationwide delivery.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={scrollToCatalog}
              className="px-6 py-3 bg-[#FF4D1C] hover:bg-[#E03E10] text-white text-sm font-semibold rounded-lg inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Explore Collection</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setFitFinderOpen(true)}
              className="px-5 py-3 bg-white/10 hover:bg-white/15 text-white text-sm font-medium rounded-lg inline-flex items-center gap-2 border border-white/15 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Ruler className="w-4 h-4 text-[#FF4D1C]" />
              <span>
                {fitProfile
                  ? `Your Fit: ${fitProfile.apparelSize} / ${fitProfile.shoeSize}`
                  : 'Launch Fit Finder'}
              </span>
            </button>
          </div>
        </div>

        <div className="lg:col-span-6 relative min-h-[280px] sm:min-h-[360px] lg:min-h-[440px] bg-zinc-900">
          <img
            src={HERO_CAMPAIGN_IMAGE}
            alt="Blaze Store editorial trench coat and tailored menswear campaign"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover lg:absolute lg:inset-0"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent lg:bg-gradient-to-r lg:from-[#111113]/50 lg:via-transparent lg:to-transparent"
          />
        </div>
      </div>

      {/* 3-Column Store Value Bar */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-5">
        <button
          type="button"
          onClick={() => setHubsOpen(true)}
          className="text-left bg-white border border-black/10 rounded-xl p-5 hover:border-black/25 transition-colors flex items-start gap-4 cursor-pointer"
        >
          <div className="w-10 h-10 rounded-lg bg-[#F3F2EF] flex items-center justify-center shrink-0 text-[#111113]">
            <Truck className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-[#111113]">
              Free Delivery Over ₦75,000
            </h2>
            <p className="text-xs text-[#52525B] mt-1 leading-relaxed">
              2-hour Lagos hub pickup or tracked express dispatch to Abuja, Port
              Harcourt &amp; nationwide.
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setFitFinderOpen(true)}
          className="text-left bg-white border border-black/10 rounded-xl p-5 hover:border-black/25 transition-colors flex items-start gap-4 cursor-pointer"
        >
          <div className="w-10 h-10 rounded-lg bg-[#F3F2EF] flex items-center justify-center shrink-0 text-[#FF4D1C]">
            <Ruler className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-[#111113]">
              Interactive Fit &amp; Size Finder
            </h2>
            <p className="text-xs text-[#52525B] mt-1 leading-relaxed">
              Calculate your exact apparel &amp; EU shoe size in seconds and
              filter the store to fit you.
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setAccountOpen(true)}
          className="text-left bg-white border border-black/10 rounded-xl p-5 hover:border-black/25 transition-colors flex items-start gap-4 cursor-pointer"
        >
          <div className="w-10 h-10 rounded-lg bg-[#F3F2EF] flex items-center justify-center shrink-0 text-[#111113]">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-[#111113]">
              Synced Account &amp; Order History
            </h2>
            <p className="text-xs text-[#52525B] mt-1 leading-relaxed">
              Sign in with Google to save your fit profile, wishlist, and
              itemized Naira receipts.
            </p>
          </div>
        </button>
      </div>

      {/* Subtle Pickup Hub Strip */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-[#F3F2EF] rounded-xl text-xs text-[#52525B]">
        <div className="flex items-center gap-2">
          <MapPin className="w-3.5 h-3.5 text-[#FF4D1C] shrink-0" />
          <span>
            5 Nigeria Pickup Hubs: Victoria Island · Ikeja GRA · Wuse II Abuja ·
            New GRA Port Harcourt · Bodija Ibadan
          </span>
        </div>
        <button
          type="button"
          onClick={() => setHubsOpen(true)}
          className="font-semibold text-[#111113] hover:text-[#FF4D1C] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          View Hub Hours →
        </button>
      </div>
    </section>
  );
}
