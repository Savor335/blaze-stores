import {
  CartItem,
  CatalogFilters,
  DeliveryMethod,
  Department,
  Product,
} from '../types/store';

export const FREE_DELIVERY_THRESHOLD_NGN = 75000;
export const EXPRESS_DELIVERY_FEE_NGN = 4500;

export function formatNaira(amount: number): string {
  const safeAmount = Number.isFinite(amount) ? Math.max(0, Math.round(amount)) : 0;
  return `₦${safeAmount.toLocaleString('en-US')}`;
}

export interface BagTotals {
  itemCount: number;
  subtotalNgn: number;
  deliveryFeeNgn: number;
  totalNgn: number;
  remainingForFreeDeliveryNgn: number;
  freeDeliveryProgressPct: number;
  qualifiesForFreeDelivery: boolean;
}

export function calculateBagTotals(
  items: CartItem[],
  deliveryMethod: DeliveryMethod = 'Express Delivery'
): BagTotals {
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotalNgn = items.reduce(
    (sum, item) => sum + item.unitPriceNgn * item.quantity,
    0
  );

  const qualifiesForFreeDelivery =
    subtotalNgn >= FREE_DELIVERY_THRESHOLD_NGN || deliveryMethod === 'Hub Pickup';

  const deliveryFeeNgn =
    items.length === 0 ? 0 : qualifiesForFreeDelivery ? 0 : EXPRESS_DELIVERY_FEE_NGN;

  const totalNgn = subtotalNgn + deliveryFeeNgn;
  const remainingForFreeDeliveryNgn = Math.max(
    0,
    FREE_DELIVERY_THRESHOLD_NGN - subtotalNgn
  );
  const freeDeliveryProgressPct = Math.min(
    100,
    Math.round((subtotalNgn / FREE_DELIVERY_THRESHOLD_NGN) * 100)
  );

  return {
    itemCount,
    subtotalNgn,
    deliveryFeeNgn,
    totalNgn,
    remainingForFreeDeliveryNgn,
    freeDeliveryProgressPct,
    qualifiesForFreeDelivery,
  };
}

export function filterAndSortProducts(
  products: Product[],
  filters: CatalogFilters
): Product[] {
  const query = filters.searchQuery.trim().toLowerCase();

  const filtered = products.filter((product) => {
    if (filters.department !== 'All' && product.department !== filters.department) {
      return false;
    }

    if (filters.brand !== 'All' && product.brand !== filters.brand) {
      return false;
    }

    if (filters.inStockOnly && !product.inStock) {
      return false;
    }

    if (filters.priceBracket === 'under-50k' && product.priceNgn >= 50000) {
      return false;
    }
    if (
      filters.priceBracket === '50k-120k' &&
      (product.priceNgn < 50000 || product.priceNgn > 120000)
    ) {
      return false;
    }
    if (filters.priceBracket === 'above-120k' && product.priceNgn <= 120000) {
      return false;
    }

    if (filters.sizeFilter !== 'All') {
      const hasExactSize = product.sizes.includes(filters.sizeFilter);
      const isOneSize = product.sizeType === 'one-size';
      if (!hasExactSize && !isOneSize) {
        return false;
      }
    }

    if (query.length > 0) {
      const searchable = [
        product.name,
        product.brand,
        product.department,
        product.category,
        product.description,
      ]
        .join(' ')
        .toLowerCase();

      if (!searchable.includes(query)) {
        return false;
      }
    }

    return true;
  });

  const sorted = [...filtered];
  sorted.sort((a, b) => {
    switch (filters.sortBy) {
      case 'price-asc':
        return a.priceNgn - b.priceNgn || a.featuredRank - b.featuredRank;
      case 'price-desc':
        return b.priceNgn - a.priceNgn || a.featuredRank - b.featuredRank;
      case 'rating':
        return b.rating - a.rating || b.reviewCount - a.reviewCount;
      case 'featured':
      default:
        return a.featuredRank - b.featuredRank;
    }
  });

  return sorted;
}

export function getUniqueBrands(
  products: Product[],
  department: Department = 'All'
): string[] {
  const scoped =
    department === 'All'
      ? products
      : products.filter((p) => p.department === department);
  return Array.from(new Set(scoped.map((p) => p.brand))).sort((a, b) =>
    a.localeCompare(b)
  );
}

export function makeCartItemId(
  productId: string,
  size: string,
  color: string
): string {
  return `${productId}__${size}__${color}`;
}
