export type Department =
  | 'All'
  | 'Women'
  | 'Men'
  | 'Sports'
  | 'Home'
  | 'Beauty'
  | 'Jewellery'
  | 'Tech';

export type ApparelSize = 'XS' | 'S' | 'M' | 'L' | 'XL' | 'XXL';
export type ShoeSize =
  | 'EU 37'
  | 'EU 38'
  | 'EU 39'
  | 'EU 40'
  | 'EU 41'
  | 'EU 42'
  | 'EU 43'
  | 'EU 44'
  | 'EU 45'
  | 'EU 46';

export type FitPreference = 'Slim' | 'Regular' | 'Relaxed';

export type SortOption = 'featured' | 'price-asc' | 'price-desc' | 'rating';

export type PriceBracket = 'all' | 'under-50k' | '50k-120k' | 'above-120k';

export type DeliveryMethod = 'Express Delivery' | 'Hub Pickup';

export type PaymentMethod = 'Card Payment' | 'Bank Transfer' | 'Pay on Delivery';

export type VisualVariant =
  | 'blazer'
  | 'watch'
  | 'serum'
  | 'sunglasses'
  | 'lamp'
  | 'jacket'
  | 'pendant'
  | 'keyboard';

export interface ProductColor {
  name: string;
  hex: string;
}

export interface Product {
  id: string;
  name: string;
  brand: string;
  department: Exclude<Department, 'All'>;
  category: string;
  sizeType: 'apparel' | 'footwear' | 'one-size';
  sizes: string[];
  colors: ProductColor[];
  priceNgn: number;
  compareAtNgn?: number;
  rating: number;
  reviewCount: number;
  inStock: boolean;
  stockCount: number;
  description: string;
  fitNote: string;
  imageUrl?: string;
  visualVariant?: VisualVariant;
  tag?: 'New Arrival' | 'Limited Run' | 'Best Seller';
  featuredRank: number;
}

export interface CartItem {
  id: string; // productId + size + color
  productId: string;
  name: string;
  brand: string;
  department: Exclude<Department, 'All'>;
  size: string;
  color: string;
  unitPriceNgn: number;
  quantity: number;
  imageUrl?: string;
  visualVariant?: VisualVariant;
}

export interface FitProfile {
  apparelSize: ApparelSize;
  shoeSize: ShoeSize;
  fitPreference: FitPreference;
  heightCm?: number;
  weightKg?: number;
  footLengthCm?: number;
}

export interface ShippingAddress {
  fullName: string;
  phone: string;
  street: string;
  city: string;
  state: string;
}

export interface OrderItem {
  productId: string;
  name: string;
  brand: string;
  size: string;
  color: string;
  quantity: number;
  unitPriceNgn: number;
}

export interface OrderRecord {
  id: string;
  orderNumber: string;
  userId: string;
  items: OrderItem[];
  subtotalNgn: number;
  deliveryFeeNgn: number;
  totalNgn: number;
  deliveryMethod: DeliveryMethod;
  shippingAddress: ShippingAddress;
  paymentMethod: PaymentMethod;
  paymentReference?: string;
  paymentStatus: 'Paid' | 'Pay on Delivery';
  paymentProvider?: 'Paystack' | 'Paystack Sandbox' | 'Pay on Delivery';
  status: 'Confirmed' | 'Preparing Dispatch';
  createdAtIso: string;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoUrl?: string;
  savedFit?: FitProfile;
  defaultAddress?: ShippingAddress;
}

export interface CatalogFilters {
  searchQuery: string;
  department: Department;
  brand: string;
  priceBracket: PriceBracket;
  inStockOnly: boolean;
  sizeFilter: string;
  sortBy: SortOption;
}
