import { RefObject, useMemo } from 'react';
import { Eye, Heart, RotateCcw, Ruler, Search, ShoppingBag, Star } from 'lucide-react';
import { DEPARTMENTS, FEATURED_BRANDS } from '../data/catalog';
import { useStore } from '../context/StoreContext';
import {
  filterAndSortProducts,
  formatNaira,
  getUniqueBrands,
} from '../utils/catalogLogic';
import { PriceBracket, Product, SortOption } from '../types/store';
import { ProductVisual } from './ProductVisual';

interface CatalogSectionProps {
  searchInputRef: RefObject<HTMLInputElement | null>;
}

export function CatalogSection({ searchInputRef }: CatalogSectionProps) {
  const {
    filters,
    setFilters,
    resetFilters,
    fitProfile,
    setFitFinderOpen,
    setQuickViewProduct,
    addToBag,
    wishlistIds,
    toggleWishlist,
    setBagOpen,
    products,
  } = useStore();

  const availableBrands = useMemo(
    () => getUniqueBrands(products, filters.department),
    [products, filters.department]
  );

  const filteredProducts = useMemo(
    () => filterAndSortProducts(products, filters),
    [products, filters]
  );

  const hasActiveFilters =
    filters.searchQuery.trim().length > 0 ||
    filters.department !== 'All' ||
    filters.brand !== 'All' ||
    filters.priceBracket !== 'all' ||
    filters.inStockOnly ||
    filters.sizeFilter !== 'All' ||
    filters.sortBy !== 'featured';

  const handleQuickAdd = (product: Product) => {
    const preferredSize =
      fitProfile && product.sizeType === 'apparel' && product.sizes.includes(fitProfile.apparelSize)
        ? fitProfile.apparelSize
        : fitProfile && product.sizeType === 'footwear' && product.sizes.includes(fitProfile.shoeSize)
          ? fitProfile.shoeSize
          : product.sizes[0];
    const defaultColor = product.colors[0]?.name || 'Standard';
    addToBag(product, preferredSize, defaultColor, 1);
    setBagOpen(true);
  };

  return (
    <section
      id="catalog-section"
      className="max-w-7xl mx-auto px-4 sm:px-6 pt-4 pb-16 space-y-6"
    >
      {/* Search + Department Bar */}
      <div className="bg-white border border-black/10 rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-[#111113]">
              Storefront Catalog
            </h2>
            <p className="text-sm text-[#52525B] mt-0.5">
              Instant search across {products.length} curated pieces and{' '}
              {FEATURED_BRANDS.length} partner brands
            </p>
          </div>

          <div className="relative w-full lg:w-96">
            <label htmlFor="catalog-search" className="sr-only">
              Search products, stores or brands
            </label>
            <Search className="w-4 h-4 text-[#52525B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              ref={searchInputRef}
              id="catalog-search"
              type="search"
              value={filters.searchQuery}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, searchQuery: e.target.value }))
              }
              placeholder="Search sneakers, blazers, espresso, brands..."
              className="w-full h-11 pl-10 pr-4 text-sm bg-[#FAFAFA] border border-black/15 rounded-lg text-[#111113] placeholder:text-[#52525B]/70 focus:outline-none focus:border-[#FF4D1C] focus:ring-2 focus:ring-[#FF4D1C]/15"
            />
          </div>
        </div>

        {/* Department Tabs */}
        <div
          role="tablist"
          aria-label="Filter by department"
          className="flex items-center gap-1.5 overflow-x-auto pb-1"
        >
          {DEPARTMENTS.map((dept) => {
            const active = filters.department === dept;
            return (
              <button
                key={dept}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() =>
                  setFilters((prev) => ({
                    ...prev,
                    department: dept,
                    brand: 'All',
                  }))
                }
                className={`px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#111113] text-white'
                    : 'bg-[#F3F2EF] text-[#52525B] hover:text-[#111113] hover:bg-black/10'
                }`}
              >
                {dept}
              </button>
            );
          })}
        </div>

        {/* Facet Filters & Sort Bar */}
        <div className="pt-4 border-t border-black/10 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <div>
              <label htmlFor="brand-filter" className="sr-only">
                Filter by brand
              </label>
              <select
                id="brand-filter"
                value={filters.brand}
                onChange={(e) =>
                  setFilters((prev) => ({ ...prev, brand: e.target.value }))
                }
                className="h-10 px-3 text-xs font-medium bg-[#FAFAFA] border border-black/15 rounded-lg text-[#111113] focus:outline-none focus:border-[#FF4D1C] cursor-pointer"
              >
                <option value="All">All Brands</option>
                {availableBrands.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="price-filter" className="sr-only">
                Filter by price bracket
              </label>
              <select
                id="price-filter"
                value={filters.priceBracket}
                onChange={(e) =>
                  setFilters((prev) => ({
                    ...prev,
                    priceBracket: e.target.value as PriceBracket,
                  }))
                }
                className="h-10 px-3 text-xs font-medium bg-[#FAFAFA] border border-black/15 rounded-lg text-[#111113] focus:outline-none focus:border-[#FF4D1C] cursor-pointer"
              >
                <option value="all">All Prices (₦)</option>
                <option value="under-50k">Under ₦50,000</option>
                <option value="50k-120k">₦50,000 – ₦120,000</option>
                <option value="above-120k">Above ₦120,000</option>
              </select>
            </div>

            {fitProfile ? (
              <button
                type="button"
                onClick={() => {
                  const activeFitSize =
                    filters.department === 'Sports'
                      ? fitProfile.shoeSize
                      : fitProfile.apparelSize;
                  setFilters((prev) => ({
                    ...prev,
                    sizeFilter:
                      prev.sizeFilter === activeFitSize ? 'All' : activeFitSize,
                  }));
                }}
                className={`h-10 px-3 text-xs font-medium rounded-lg border inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  filters.sizeFilter !== 'All'
                    ? 'bg-[#FF4D1C]/10 border-[#FF4D1C] text-[#E03E10]'
                    : 'bg-[#FAFAFA] border-black/15 text-[#111113] hover:border-black/30'
                }`}
              >
                <Ruler className="w-3.5 h-3.5" />
                <span>
                  {filters.sizeFilter !== 'All'
                    ? `Filtered: ${filters.sizeFilter}`
                    : `Apply My Fit (${fitProfile.apparelSize} / ${fitProfile.shoeSize})`}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setFitFinderOpen(true)}
                className="h-10 px-3 text-xs font-medium rounded-lg border border-black/15 bg-[#FAFAFA] text-[#111113] hover:border-[#FF4D1C] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Ruler className="w-3.5 h-3.5 text-[#FF4D1C]" />
                <span>Find My Size</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs text-[#52525B] tabular-nums">
              {filteredProducts.length}{' '}
              {filteredProducts.length === 1 ? 'item' : 'items'}
            </span>

            <div>
              <label htmlFor="sort-select" className="sr-only">
                Sort products
              </label>
              <select
                id="sort-select"
                value={filters.sortBy}
                onChange={(e) =>
                  setFilters((prev) => ({
                    ...prev,
                    sortBy: e.target.value as SortOption,
                  }))
                }
                className="h-10 px-3 text-xs font-medium bg-[#FAFAFA] border border-black/15 rounded-lg text-[#111113] focus:outline-none focus:border-[#FF4D1C] cursor-pointer"
              >
                <option value="featured">Sort: Featured</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="rating">Top Rated</option>
              </select>
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="h-10 px-3 text-xs font-medium text-[#52525B] hover:text-[#111113] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Product Grid or Empty State */}
      {filteredProducts.length === 0 ? (
        <div className="bg-white border border-black/10 rounded-2xl p-12 text-center space-y-4">
          <p className="text-sm font-semibold text-[#111113]">
            No items match your current search or filters
          </p>
          <p className="text-sm text-[#52525B] max-w-md mx-auto">
            Try clearing your size or price filter, or explore another department
            across Blaze Store.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="px-5 py-2.5 bg-[#111113] text-white text-sm font-medium rounded-lg hover:bg-[#FF4D1C] transition-colors cursor-pointer"
          >
            Show All Products
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProducts.map((product) => {
            const isWishlisted = wishlistIds.includes(product.id);
            return (
              <article
                key={product.id}
                className="group bg-white border border-black/10 rounded-xl overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-md"
              >
                {/* 4:3 Imagery Area */}
                <div className="relative aspect-[4/3] bg-[#F3F2EF] overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setQuickViewProduct(product)}
                    aria-label={`Quick view ${product.name}`}
                    className="w-full h-full block text-left cursor-pointer"
                  >
                    <ProductVisual
                      name={product.name}
                      brand={product.brand}
                      imageUrl={product.imageUrl}
                      visualVariant={product.visualVariant}
                      className="transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  </button>

                  {product.tag && (
                    <span className="absolute top-3 left-3 bg-[#111113]/85 text-white text-[11px] font-medium px-2.5 py-1 rounded">
                      {product.tag}
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={() => void toggleWishlist(product.id)}
                    aria-label={
                      isWishlisted
                        ? `Remove ${product.name} from wishlist`
                        : `Save ${product.name} to wishlist`
                    }
                    className={`absolute top-3 right-3 w-9 h-9 rounded-lg flex items-center justify-center border transition-colors cursor-pointer ${
                      isWishlisted
                        ? 'bg-[#FF4D1C] border-[#FF4D1C] text-white'
                        : 'bg-white/90 border-black/10 text-[#111113] hover:bg-white'
                    }`}
                  >
                    <Heart
                      className={`w-4 h-4 ${isWishlisted ? 'fill-current' : ''}`}
                    />
                  </button>
                </div>

                {/* Card Details */}
                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs text-[#52525B]">
                      <span className="truncate">
                        {product.brand} · {product.department}
                      </span>
                      <span className="inline-flex items-center gap-1 tabular-nums shrink-0 text-[#111113] font-medium">
                        <Star className="w-3.5 h-3.5 fill-[#FF4D1C] text-[#FF4D1C]" />
                        {product.rating.toFixed(1)}
                      </span>
                    </div>

                    <h3 className="text-base font-semibold text-[#111113] leading-snug">
                      <button
                        type="button"
                        onClick={() => setQuickViewProduct(product)}
                        className="text-left hover:text-[#FF4D1C] transition-colors cursor-pointer"
                      >
                        {product.name}
                      </button>
                    </h3>

                    <div className="flex items-baseline gap-2 pt-0.5">
                      <span className="font-mono-tabular text-[15px] font-semibold text-[#111113]">
                        {formatNaira(product.priceNgn)}
                      </span>
                      {product.compareAtNgn && (
                        <span className="font-mono-tabular text-xs text-[#52525B] line-through">
                          {formatNaira(product.compareAtNgn)}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Card Actions */}
                  <div className="flex items-center gap-2 pt-2 border-t border-black/8">
                    <button
                      type="button"
                      onClick={() => setQuickViewProduct(product)}
                      className="flex-1 h-10 px-3 text-xs font-medium bg-[#F3F2EF] hover:bg-black/10 text-[#111113] rounded-lg inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Quick View</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleQuickAdd(product)}
                      className="flex-1 h-10 px-3 text-xs font-semibold bg-[#111113] hover:bg-[#FF4D1C] text-white rounded-lg inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <ShoppingBag className="w-3.5 h-3.5" />
                      <span>Add to Bag</span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
