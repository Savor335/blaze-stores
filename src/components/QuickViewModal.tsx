import { useEffect, useState } from 'react';
import { Check, Heart, Minus, Plus, Ruler, ShoppingBag, Star, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatNaira } from '../utils/catalogLogic';
import { ProductVisual } from './ProductVisual';

export function QuickViewModal() {
  const {
    quickViewProduct,
    setQuickViewProduct,
    fitProfile,
    setFitFinderOpen,
    addToBag,
    setBagOpen,
    wishlistIds,
    toggleWishlist,
  } = useStore();

  const [selectedColor, setSelectedColor] = useState('');
  const [selectedSize, setSelectedSize] = useState('');
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    if (!quickViewProduct) return;
    setSelectedColor(quickViewProduct.colors[0]?.name || 'Standard');
    const matchedFit =
      fitProfile && quickViewProduct.sizeType === 'apparel'
        ? quickViewProduct.sizes.includes(fitProfile.apparelSize)
          ? fitProfile.apparelSize
          : quickViewProduct.sizes[0]
        : fitProfile && quickViewProduct.sizeType === 'footwear'
          ? quickViewProduct.sizes.includes(fitProfile.shoeSize)
            ? fitProfile.shoeSize
            : quickViewProduct.sizes[0]
          : quickViewProduct.sizes[0];
    setSelectedSize(matchedFit);
    setQuantity(1);
  }, [quickViewProduct, fitProfile]);

  useEffect(() => {
    if (!quickViewProduct) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setQuickViewProduct(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [quickViewProduct, setQuickViewProduct]);

  if (!quickViewProduct) return null;

  const isWishlisted = wishlistIds.includes(quickViewProduct.id);
  const recommendedSize =
    fitProfile && quickViewProduct.sizeType === 'apparel'
      ? fitProfile.apparelSize
      : fitProfile && quickViewProduct.sizeType === 'footwear'
        ? fitProfile.shoeSize
        : null;

  const handleAdd = () => {
    addToBag(quickViewProduct, selectedSize, selectedColor, quantity);
    setQuickViewProduct(null);
    setBagOpen(true);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-view-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs"
      onClick={() => setQuickViewProduct(null)}
    >
      <div
        className="bg-white border border-black/10 rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto grid grid-cols-1 md:grid-cols-12 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Left: Product Imagery */}
        <div className="md:col-span-6 bg-[#F3F2EF] relative min-h-[280px] md:min-h-[460px]">
          <ProductVisual
            name={quickViewProduct.name}
            brand={quickViewProduct.brand}
            imageUrl={quickViewProduct.imageUrl}
            visualVariant={quickViewProduct.visualVariant}
          />
          {quickViewProduct.tag && (
            <span className="absolute top-4 left-4 bg-[#111113] text-white text-xs font-medium px-3 py-1 rounded">
              {quickViewProduct.tag}
            </span>
          )}
        </div>

        {/* Right: Contiguous Purchase Module */}
        <div className="md:col-span-6 p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div className="space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-[#52525B]">
                  {quickViewProduct.brand} · {quickViewProduct.department} ·{' '}
                  {quickViewProduct.category}
                </p>
                <h2
                  id="quick-view-title"
                  className="font-display text-2xl font-bold text-[#111113] mt-1 leading-tight"
                >
                  {quickViewProduct.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setQuickViewProduct(null)}
                aria-label="Close product quick view"
                className="w-9 h-9 rounded-lg bg-[#F3F2EF] hover:bg-black/10 flex items-center justify-center shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center justify-between gap-4 pb-4 border-b border-black/10">
              <div className="flex items-baseline gap-2.5">
                <span className="font-mono-tabular text-2xl font-bold text-[#111113]">
                  {formatNaira(quickViewProduct.priceNgn)}
                </span>
                {quickViewProduct.compareAtNgn && (
                  <span className="font-mono-tabular text-sm text-[#52525B] line-through">
                    {formatNaira(quickViewProduct.compareAtNgn)}
                  </span>
                )}
              </div>
              <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#111113]">
                <Star className="w-4 h-4 fill-[#FF4D1C] text-[#FF4D1C]" />
                <span className="tabular-nums">
                  {quickViewProduct.rating.toFixed(1)} ({quickViewProduct.reviewCount})
                </span>
              </div>
            </div>

            <p className="text-sm text-[#52525B] leading-relaxed">
              {quickViewProduct.description}
            </p>

            {/* Color Selection */}
            <div className="space-y-2">
              <p className="text-xs font-semibold text-[#111113]">
                Finish: <span className="font-normal text-[#52525B]">{selectedColor}</span>
              </p>
              <div className="flex flex-wrap items-center gap-2">
                {quickViewProduct.colors.map((c) => {
                  const active = selectedColor === c.name;
                  return (
                    <button
                      key={c.name}
                      type="button"
                      onClick={() => setSelectedColor(c.name)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium border inline-flex items-center gap-2 transition-colors cursor-pointer ${
                        active
                          ? 'border-[#111113] bg-[#111113] text-white'
                          : 'border-black/15 bg-white text-[#111113] hover:border-black/35'
                      }`}
                    >
                      <span
                        className="w-3 h-3 rounded-full border border-black/20"
                        style={{ backgroundColor: c.hex }}
                      />
                      <span>{c.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Size Selection */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-[#111113]">
                  Select Size
                  {recommendedSize && (
                    <span className="ml-2 text-[#FF4D1C] font-medium">
                      (Your Fit: {recommendedSize})
                    </span>
                  )}
                </p>
                {quickViewProduct.sizeType !== 'one-size' && (
                  <button
                    type="button"
                    onClick={() => {
                      setQuickViewProduct(null);
                      setFitFinderOpen(true);
                    }}
                    className="text-xs font-medium text-[#52525B] hover:text-[#FF4D1C] inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Ruler className="w-3.5 h-3.5" />
                    <span>Size Guide</span>
                  </button>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                {quickViewProduct.sizes.map((size) => {
                  const active = selectedSize === size;
                  const isFitMatch = recommendedSize === size;
                  return (
                    <button
                      key={size}
                      type="button"
                      onClick={() => setSelectedSize(size)}
                      className={`h-10 px-3.5 rounded-lg text-xs font-semibold border inline-flex items-center gap-1.5 cursor-pointer ${
                        active
                          ? 'bg-[#111113] text-white border-[#111113]'
                          : isFitMatch
                            ? 'bg-[#FF4D1C]/10 text-[#E03E10] border-[#FF4D1C]'
                            : 'bg-[#FAFAFA] text-[#111113] border-black/15 hover:border-black/40'
                      }`}
                    >
                      <span>{size}</span>
                      {active && <Check className="w-3 h-3" />}
                    </button>
                  );
                })}
              </div>
              <p className="text-xs text-[#52525B]">{quickViewProduct.fitNote}</p>
            </div>
          </div>

          {/* Quantity & Buy Actions */}
          <div className="space-y-3 pt-4 border-t border-black/10">
            <div className="flex items-center justify-between text-xs text-[#52525B]">
              <span>
                Availability:{' '}
                <strong className="text-[#111113]">
                  In Stock ({quickViewProduct.stockCount} ready to dispatch)
                </strong>
              </span>
            </div>

            <div className="flex items-center gap-2.5">
              <div className="h-11 inline-flex items-center border border-black/15 rounded-lg bg-[#FAFAFA]">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="w-10 h-full flex items-center justify-center hover:bg-black/5 cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="w-8 text-center text-sm font-mono-tabular font-semibold">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(10, q + 1))}
                  aria-label="Increase quantity"
                  className="w-10 h-full flex items-center justify-center hover:bg-black/5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>

              <button
                type="button"
                onClick={handleAdd}
                className="flex-1 h-11 px-5 bg-[#FF4D1C] hover:bg-[#E03E10] text-white text-sm font-semibold rounded-lg inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>
                  Add to Bag ·{' '}
                  {formatNaira(quickViewProduct.priceNgn * quantity)}
                </span>
              </button>

              <button
                type="button"
                onClick={() => void toggleWishlist(quickViewProduct.id)}
                aria-label={
                  isWishlisted ? 'Remove from wishlist' : 'Save to wishlist'
                }
                className={`w-11 h-11 rounded-lg border flex items-center justify-center transition-colors shrink-0 cursor-pointer ${
                  isWishlisted
                    ? 'bg-[#111113] border-[#111113] text-[#FF4D1C]'
                    : 'bg-white border-black/15 text-[#111113] hover:border-black/40'
                }`}
              >
                <Heart
                  className={`w-4 h-4 ${isWishlisted ? 'fill-current' : ''}`}
                />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
