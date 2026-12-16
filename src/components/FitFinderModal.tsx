import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Ruler, Sparkles, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { FitPreference } from '../types/store';
import { calculateApparelFit, calculateShoeFit } from '../utils/fitFinder';

const FIT_PREFERENCES: FitPreference[] = ['Slim', 'Regular', 'Relaxed'];

export function FitFinderModal() {
  const {
    fitFinderOpen,
    setFitFinderOpen,
    fitProfile,
    saveFitProfile,
    setFilters,
  } = useStore();

  const [mode, setMode] = useState<'apparel' | 'footwear'>('apparel');
  const [heightCm, setHeightCm] = useState(fitProfile?.heightCm || 176);
  const [weightKg, setWeightKg] = useState(fitProfile?.weightKg || 72);
  const [footLengthCm, setFootLengthCm] = useState(
    fitProfile?.footLengthCm || 27.0
  );
  const [fitPreference, setFitPreference] = useState<FitPreference>(
    fitProfile?.fitPreference || 'Regular'
  );
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!fitFinderOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFitFinderOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [fitFinderOpen, setFitFinderOpen]);

  const apparelResult = useMemo(
    () => calculateApparelFit({ heightCm, weightKg, fitPreference }),
    [heightCm, weightKg, fitPreference]
  );

  const shoeResult = useMemo(
    () => calculateShoeFit({ footLengthCm, fitPreference }),
    [footLengthCm, fitPreference]
  );

  if (!fitFinderOpen) return null;

  const handleSaveAndApply = async (applyFilter: boolean) => {
    setSaving(true);
    try {
      await saveFitProfile({
        apparelSize: apparelResult.size,
        shoeSize: shoeResult.size,
        fitPreference,
        heightCm,
        weightKg,
        footLengthCm,
      });

      if (applyFilter) {
        setFilters((prev) => ({
          ...prev,
          sizeFilter: mode === 'apparel' ? apparelResult.size : shoeResult.size,
          department: mode === 'footwear' ? 'Sports' : prev.department,
        }));
        setFitFinderOpen(false);
        const el = document.getElementById('catalog-section');
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="fit-finder-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs"
      onClick={() => setFitFinderOpen(false)}
    >
      <div
        className="bg-white border border-black/10 rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl p-6 sm:p-8 space-y-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#FF4D1C]">
              Blaze Fit Lab
            </p>
            <h2
              id="fit-finder-title"
              className="font-display text-2xl font-bold text-[#111113]"
            >
              Interactive Fit &amp; Size Finder
            </h2>
            <p className="text-sm text-[#52525B]">
              Dial in your measurements once to pre-select sizes across Blaze
              Store and filter in-stock items.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setFitFinderOpen(false)}
            aria-label="Close Fit Finder"
            className="w-9 h-9 rounded-lg bg-[#F3F2EF] hover:bg-black/10 flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Category Switcher */}
        <div
          role="tablist"
          aria-label="Fit calculator mode"
          className="grid grid-cols-2 gap-1.5 p-1 bg-[#F3F2EF] rounded-xl"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'apparel'}
            onClick={() => setMode('apparel')}
            className={`py-2.5 text-sm font-semibold rounded-lg transition-colors cursor-pointer ${
              mode === 'apparel'
                ? 'bg-white text-[#111113] shadow-xs'
                : 'text-[#52525B] hover:text-[#111113]'
            }`}
          >
            Apparel &amp; Outerwear
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'footwear'}
            onClick={() => setMode('footwear')}
            className={`py-2.5 text-sm font-semibold rounded-lg transition-colors cursor-pointer ${
              mode === 'footwear'
                ? 'bg-white text-[#111113] shadow-xs'
                : 'text-[#52525B] hover:text-[#111113]'
            }`}
          >
            Sneakers &amp; Footwear
          </button>
        </div>

        {/* Measurement Inputs */}
        {mode === 'apparel' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label
                htmlFor="fit-height"
                className="block text-xs font-semibold text-[#111113]"
              >
                Height (cm)
              </label>
              <input
                id="fit-height"
                type="number"
                min={140}
                max={220}
                value={heightCm}
                onChange={(e) => setHeightCm(Number(e.target.value))}
                className="w-full h-11 px-3.5 text-sm font-mono-tabular bg-[#FAFAFA] border border-black/15 rounded-lg focus:outline-none focus:border-[#FF4D1C]"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="fit-weight"
                className="block text-xs font-semibold text-[#111113]"
              >
                Weight (kg)
              </label>
              <input
                id="fit-weight"
                type="number"
                min={40}
                max={180}
                value={weightKg}
                onChange={(e) => setWeightKg(Number(e.target.value))}
                className="w-full h-11 px-3.5 text-sm font-mono-tabular bg-[#FAFAFA] border border-black/15 rounded-lg focus:outline-none focus:border-[#FF4D1C]"
              />
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label
                htmlFor="fit-foot-length"
                className="text-xs font-semibold text-[#111113]"
              >
                Foot Length (Heel to Longest Toe in cm)
              </label>
              <span className="font-mono-tabular text-sm font-semibold text-[#FF4D1C]">
                {footLengthCm.toFixed(1)} cm
              </span>
            </div>
            <input
              id="fit-foot-length"
              type="range"
              min={22.5}
              max={30.5}
              step={0.1}
              value={footLengthCm}
              onChange={(e) => setFootLengthCm(Number(e.target.value))}
              className="w-full accent-[#FF4D1C] cursor-pointer"
            />
            <div className="flex justify-between text-[11px] font-mono-tabular text-[#52525B]">
              <span>22.5 cm (EU 37)</span>
              <span>26.5 cm (EU 42)</span>
              <span>30.5 cm (EU 46)</span>
            </div>
          </div>
        )}

        {/* Fit Preference */}
        <div className="space-y-2">
          <p className="text-xs font-semibold text-[#111113]">
            Preferred Silhouette
          </p>
          <div className="grid grid-cols-3 gap-2">
            {FIT_PREFERENCES.map((pref) => {
              const active = fitPreference === pref;
              return (
                <button
                  key={pref}
                  type="button"
                  onClick={() => setFitPreference(pref)}
                  className={`h-10 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#111113] text-white border-[#111113]'
                      : 'bg-[#FAFAFA] text-[#111113] border-black/15 hover:border-black/35'
                  }`}
                >
                  {pref} Fit
                </button>
              );
            })}
          </div>
        </div>

        {/* Live Recommendation Output */}
        <div className="bg-[#111113] text-[#FAFAFA] rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#FF4D1C]">
              <Ruler className="w-3.5 h-3.5" />
              <span>Recommended Blaze Size</span>
            </div>
            <div className="flex items-baseline gap-3">
              <span
                data-testid="fit-recommended-size"
                className="font-display text-3xl font-bold"
              >
                {mode === 'apparel' ? apparelResult.size : shoeResult.size}
              </span>
              <span className="text-xs text-zinc-400 font-mono-tabular">
                {mode === 'apparel'
                  ? `Chest ${apparelResult.chestRangeCm}`
                  : shoeResult.ukEquivalent}
              </span>
            </div>
            <p className="text-xs text-zinc-300 leading-relaxed">
              {mode === 'apparel' ? apparelResult.advice : shoeResult.advice}
            </p>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2">
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSaveAndApply(false)}
            className="h-11 px-5 rounded-lg border border-black/15 text-sm font-semibold text-[#111113] hover:bg-black/5 inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
          >
            <CheckCircle2 className="w-4 h-4 text-[#FF4D1C]" />
            <span>Save to Profile</span>
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSaveAndApply(true)}
            className="flex-1 h-11 px-5 rounded-lg bg-[#FF4D1C] hover:bg-[#E03E10] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
          >
            <Sparkles className="w-4 h-4" />
            <span>
              Filter Catalog to{' '}
              {mode === 'apparel' ? apparelResult.size : shoeResult.size}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
