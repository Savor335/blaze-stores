import { useEffect } from 'react';
import { Clock, MapPin, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { PICKUP_HUBS } from '../utils/validation';

export function StoreHubsModal() {
  const { hubsOpen, setHubsOpen } = useStore();

  useEffect(() => {
    if (!hubsOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setHubsOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [hubsOpen, setHubsOpen]);

  if (!hubsOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="hubs-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs"
      onClick={() => setHubsOpen(false)}
    >
      <div
        className="bg-white border border-black/10 rounded-2xl max-w-2xl w-full max-h-[85vh] overflow-y-auto shadow-2xl p-6 sm:p-8 space-y-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#FF4D1C]">
              Nigeria Fulfillment Network
            </p>
            <h2
              id="hubs-title"
              className="font-display text-2xl font-bold text-[#111113]"
            >
              Blaze Pickup &amp; Fitting Hubs
            </h2>
            <p className="text-sm text-[#52525B]">
              Select Hub Pickup at checkout for ₦0 collection fees and in-person
              fitting support.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setHubsOpen(false)}
            aria-label="Close pickup hubs"
            className="w-9 h-9 rounded-lg bg-[#F3F2EF] hover:bg-black/10 flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3">
          {PICKUP_HUBS.map((hub) => (
            <div
              key={hub.id}
              className="border border-black/10 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#FAFAFA]"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-[#FF4D1C] shrink-0" />
                  <h3 className="text-sm font-semibold text-[#111113]">
                    {hub.name}
                  </h3>
                </div>
                <p className="text-xs text-[#52525B] pl-6">{hub.address}</p>
                <p className="text-xs text-[#52525B] pl-6 inline-flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" />
                  <span>{hub.hours}</span>
                </p>
              </div>
              <span className="text-xs font-semibold text-[#111113] bg-white border border-black/10 px-3 py-1.5 rounded-lg self-start sm:self-center shrink-0">
                {hub.readyWindow}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
