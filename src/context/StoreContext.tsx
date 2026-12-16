import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { CATALOG_PRODUCTS } from '../data/catalog';
import {
  auth,
  createFirestoreProduct,
  CreateProductInput,
  createUserOrder,
  ensureUserProfile,
  fetchUserOrders,
  fetchUserWishlist,
  isUserAdmin,
  setUserWishlistItem,
  signInWithGooglePopup,
  signOutAccount,
  subscribeToFirestoreProducts,
  updateFirestoreProductStock,
  updateUserDefaultAddress,
  updateUserFitProfile,
} from '../lib/firebase';
import {
  CartItem,
  CatalogFilters,
  DeliveryMethod,
  FitProfile,
  OrderRecord,
  PaymentMethod,
  Product,
  ShippingAddress,
  UserProfile,
} from '../types/store';
import {
  BagTotals,
  calculateBagTotals,
  makeCartItemId,
} from '../utils/catalogLogic';
import { generateOrderNumber } from '../utils/validation';

const STORAGE_KEYS = {
  bag: 'blaze_store_bag_v1',
  fit: 'blaze_store_fit_v1',
  orders: 'blaze_store_orders_v1',
  wishlist: 'blaze_store_wishlist_v1',
  address: 'blaze_store_address_v1',
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeStorage<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota errors in private browsing
  }
}

interface StoreContextValue {
  authReady: boolean;
  user: User | null;
  profile: UserProfile | null;
  authBusy: boolean;
  authError: string | null;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;

  filters: CatalogFilters;
  setFilters: React.Dispatch<React.SetStateAction<CatalogFilters>>;
  resetFilters: () => void;

  bag: CartItem[];
  deliveryMethod: DeliveryMethod;
  setDeliveryMethod: (method: DeliveryMethod) => void;
  bagTotals: BagTotals;
  addToBag: (product: Product, size: string, color: string, quantity?: number) => void;
  updateBagQty: (itemId: string, delta: number) => void;
  removeFromBag: (itemId: string) => void;
  clearBag: () => void;

  fitProfile: FitProfile | null;
  saveFitProfile: (fit: FitProfile) => Promise<void>;

  wishlistIds: string[];
  toggleWishlist: (productId: string) => Promise<void>;

  orders: OrderRecord[];
  ordersLoading: boolean;
  savedAddress: ShippingAddress | null;
  placeOrder: (params: {
    shippingAddress: ShippingAddress;
    paymentMethod: PaymentMethod;
    deliveryMethod: DeliveryMethod;
    paymentReference?: string;
    paymentStatus?: 'Paid' | 'Pay on Delivery';
    paymentProvider?: 'Paystack' | 'Paystack Sandbox' | 'Pay on Delivery';
  }) => Promise<OrderRecord>;

  quickViewProduct: Product | null;
  setQuickViewProduct: (product: Product | null) => void;
  bagOpen: boolean;
  setBagOpen: (open: boolean) => void;
  fitFinderOpen: boolean;
  setFitFinderOpen: (open: boolean) => void;
  accountOpen: boolean;
  setAccountOpen: (open: boolean) => void;
  hubsOpen: boolean;
  setHubsOpen: (open: boolean) => void;

  products: Product[];
  isAdmin: boolean;
  adminOpen: boolean;
  setAdminOpen: (open: boolean) => void;
  createProduct: (input: CreateProductInput) => Promise<Product>;
  toggleStock: (productId: string, inStock: boolean) => Promise<void>;

  toastMessage: string | null;
  showToast: (message: string) => void;
}

const DEFAULT_FILTERS: CatalogFilters = {
  searchQuery: '',
  department: 'All',
  brand: 'All',
  priceBracket: 'all',
  inStockOnly: false,
  sizeFilter: 'All',
  sortBy: 'featured',
};

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [filters, setFilters] = useState<CatalogFilters>(DEFAULT_FILTERS);
  const [bag, setBag] = useState<CartItem[]>(() =>
    readStorage<CartItem[]>(STORAGE_KEYS.bag, [])
  );
  const [deliveryMethod, setDeliveryMethod] =
    useState<DeliveryMethod>('Express Delivery');
  const [fitProfile, setFitProfile] = useState<FitProfile | null>(() =>
    readStorage<FitProfile | null>(STORAGE_KEYS.fit, null)
  );
  const [wishlistIds, setWishlistIds] = useState<string[]>(() =>
    readStorage<string[]>(STORAGE_KEYS.wishlist, [])
  );
  const [orders, setOrders] = useState<OrderRecord[]>(() =>
    readStorage<OrderRecord[]>(STORAGE_KEYS.orders, [])
  );
  const [savedAddress, setSavedAddress] = useState<ShippingAddress | null>(() =>
    readStorage<ShippingAddress | null>(STORAGE_KEYS.address, null)
  );
  const [ordersLoading, setOrdersLoading] = useState(false);

  const [firestoreProducts, setFirestoreProducts] = useState<Product[]>([]);
  const [adminOpen, setAdminOpen] = useState(false);

  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const [bagOpen, setBagOpen] = useState(false);
  const [fitFinderOpen, setFitFinderOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [hubsOpen, setHubsOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
  }, []);

  // Real-time Firestore catalog subscription
  useEffect(() => {
    const unsub = subscribeToFirestoreProducts(
      (items) => {
        setFirestoreProducts(items);
      },
      () => {
        // Fall back gracefully to static catalog on permission or offline state
      }
    );
    return () => unsub();
  }, []);

  // Merge static baseline catalog with dynamic Firestore products
  const products = useMemo(() => {
    const map = new Map<string, Product>();
    for (const item of CATALOG_PRODUCTS) {
      map.set(item.id, item);
    }
    for (const item of firestoreProducts) {
      map.set(item.id, item);
    }
    return Array.from(map.values()).sort(
      (a, b) => (b.featuredRank ?? 0) - (a.featuredRank ?? 0)
    );
  }, [firestoreProducts]);

  const isAdmin = useMemo(() => isUserAdmin(user?.email), [user?.email]);

  // Hash listener for discreet #admin URL entry
  useEffect(() => {
    const checkHash = () => {
      const hash = window.location.hash.toLowerCase();
      if (hash === '#admin' || hash === '#blaze-admin') {
        setAdminOpen(true);
      }
    };
    checkHash();
    window.addEventListener('hashchange', checkHash);
    return () => window.removeEventListener('hashchange', checkHash);
  }, []);

  const createProduct = useCallback(
    async (input: CreateProductInput): Promise<Product> => {
      const created = await createFirestoreProduct(input);
      setFirestoreProducts((prev) => [
        created,
        ...prev.filter((p) => p.id !== created.id),
      ]);
      showToast(`Added ${created.name} to catalog`);
      return created;
    },
    [showToast]
  );

  const toggleStock = useCallback(
    async (productId: string, inStock: boolean): Promise<void> => {
      await updateFirestoreProductStock(productId, inStock);
      setFirestoreProducts((prev) =>
        prev.map((p) => (p.id === productId ? { ...p, inStock } : p))
      );
      showToast(`Stock updated: ${inStock ? 'In Stock' : 'Out of Stock'}`);
    },
    [showToast]
  );

  useEffect(() => {
    if (!toastMessage) return;
    const id = window.setTimeout(() => setToastMessage(null), 3200);
    return () => window.clearTimeout(id);
  }, [toastMessage]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.bag, bag);
  }, [bag]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.fit, fitProfile);
  }, [fitProfile]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.wishlist, wishlistIds);
  }, [wishlistIds]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.address, savedAddress);
  }, [savedAddress]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);

      if (!nextUser) {
        setProfile(null);
        setOrders(readStorage<OrderRecord[]>(STORAGE_KEYS.orders, []));
        setWishlistIds(readStorage<string[]>(STORAGE_KEYS.wishlist, []));
        return;
      }

      setOrdersLoading(true);
      try {
        const userProf = await ensureUserProfile(nextUser);
        setProfile(userProf);
        if (userProf.savedFit) {
          setFitProfile(userProf.savedFit);
        }
        if (userProf.defaultAddress) {
          setSavedAddress(userProf.defaultAddress);
        }
        const [cloudOrders, cloudWishlist] = await Promise.all([
          fetchUserOrders(nextUser.uid),
          fetchUserWishlist(nextUser.uid),
        ]);
        setOrders(cloudOrders);
        setWishlistIds((prev) => Array.from(new Set([...cloudOrders.length >= 0 ? cloudWishlist : prev])));
      } catch (err) {
        console.error('Failed loading authenticated account data:', err);
      } finally {
        setOrdersLoading(false);
      }
    });

    return unsubscribe;
  }, []);

  const signIn = useCallback(async () => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      await signInWithGooglePopup();
      showToast('Signed in to Blaze Store');
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Unable to sign in right now.';
      setAuthError(msg);
    } finally {
      setAuthBusy(false);
    }
  }, [showToast]);

  const signOut = useCallback(async () => {
    setAuthBusy(true);
    try {
      await signOutAccount();
      showToast('Signed out');
    } finally {
      setAuthBusy(false);
    }
  }, [showToast]);

  const resetFilters = useCallback(() => {
    setFilters(DEFAULT_FILTERS);
  }, []);

  const bagTotals = useMemo(
    () => calculateBagTotals(bag, deliveryMethod),
    [bag, deliveryMethod]
  );

  const addToBag = useCallback(
    (product: Product, size: string, color: string, quantity = 1) => {
      const id = makeCartItemId(product.id, size, color);
      setBag((prev) => {
        const existing = prev.find((item) => item.id === id);
        if (existing) {
          return prev.map((item) =>
            item.id === id
              ? { ...item, quantity: Math.min(50, item.quantity + quantity) }
              : item
          );
        }
        return [
          ...prev,
          {
            id,
            productId: product.id,
            name: product.name,
            brand: product.brand,
            department: product.department,
            size,
            color,
            unitPriceNgn: product.priceNgn,
            quantity,
            imageUrl: product.imageUrl,
            visualVariant: product.visualVariant,
          },
        ];
      });
      showToast(`Added ${product.name} (${size}) to bag`);
    },
    [showToast]
  );

  const updateBagQty = useCallback((itemId: string, delta: number) => {
    setBag((prev) =>
      prev
        .map((item) =>
          item.id === itemId
            ? { ...item, quantity: Math.min(50, item.quantity + delta) }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  }, []);

  const removeFromBag = useCallback((itemId: string) => {
    setBag((prev) => prev.filter((item) => item.id !== itemId));
  }, []);

  const clearBag = useCallback(() => {
    setBag([]);
  }, []);

  const saveFitProfile = useCallback(
    async (fit: FitProfile) => {
      setFitProfile(fit);
      if (user) {
        await updateUserFitProfile(user.uid, fit);
      }
      showToast(`Fit profile saved: ${fit.apparelSize} / ${fit.shoeSize}`);
    },
    [user, showToast]
  );

  const toggleWishlist = useCallback(
    async (productId: string) => {
      const willSave = !wishlistIds.includes(productId);
      setWishlistIds((prev) =>
        willSave
          ? [...prev, productId]
          : prev.filter((id) => id !== productId)
      );
      if (user) {
        await setUserWishlistItem(user.uid, productId, willSave);
      }
      showToast(willSave ? 'Saved to wishlist' : 'Removed from wishlist');
    },
    [user, wishlistIds, showToast]
  );

  const placeOrder = useCallback(
    async ({
      shippingAddress,
      paymentMethod,
      deliveryMethod: chosenMethod,
      paymentReference,
      paymentStatus,
      paymentProvider,
    }: {
      shippingAddress: ShippingAddress;
      paymentMethod: PaymentMethod;
      deliveryMethod: DeliveryMethod;
      paymentReference?: string;
      paymentStatus?: 'Paid' | 'Pay on Delivery';
      paymentProvider?: 'Paystack' | 'Paystack Sandbox' | 'Pay on Delivery';
    }): Promise<OrderRecord> => {
      const totals = calculateBagTotals(bag, chosenMethod);
      const orderNumber = generateOrderNumber();
      const resolvedPaymentStatus: 'Paid' | 'Pay on Delivery' =
        paymentStatus ??
        (paymentMethod === 'Pay on Delivery' ? 'Pay on Delivery' : 'Paid');
      const resolvedPaymentProvider:
        | 'Paystack'
        | 'Paystack Sandbox'
        | 'Pay on Delivery' =
        paymentProvider ??
        (paymentMethod === 'Pay on Delivery'
          ? 'Pay on Delivery'
          : 'Paystack Sandbox');

      const orderItems = bag.map((item) => ({
        productId: item.productId,
        name: item.name,
        brand: item.brand,
        size: item.size,
        color: item.color,
        quantity: item.quantity,
        unitPriceNgn: item.unitPriceNgn,
      }));

      setSavedAddress(shippingAddress);

      let created: OrderRecord;
      if (user) {
        await ensureUserProfile(user);
        await updateUserDefaultAddress(user.uid, shippingAddress);
        created = await createUserOrder(user.uid, {
          orderNumber,
          items: orderItems,
          subtotalNgn: totals.subtotalNgn,
          deliveryFeeNgn: totals.deliveryFeeNgn,
          totalNgn: totals.totalNgn,
          deliveryMethod: chosenMethod,
          shippingAddress,
          paymentMethod,
          paymentReference,
          paymentStatus: resolvedPaymentStatus,
          paymentProvider: resolvedPaymentProvider,
        });
        setOrders((prev) => [created, ...prev]);
      } else {
        created = {
          id: orderNumber.toLowerCase(),
          orderNumber,
          userId: 'guest',
          items: orderItems,
          subtotalNgn: totals.subtotalNgn,
          deliveryFeeNgn: totals.deliveryFeeNgn,
          totalNgn: totals.totalNgn,
          deliveryMethod: chosenMethod,
          shippingAddress,
          paymentMethod,
          paymentReference,
          paymentStatus: resolvedPaymentStatus,
          paymentProvider: resolvedPaymentProvider,
          status: 'Confirmed',
          createdAtIso: new Date().toISOString(),
        };
        setOrders((prev) => {
          const next = [created, ...prev];
          writeStorage(STORAGE_KEYS.orders, next);
          return next;
        });
      }

      setBag([]);
      showToast(`Order ${created.orderNumber} confirmed`);
      return created;
    },
    [bag, user, showToast]
  );

  const value: StoreContextValue = {
    authReady,
    user,
    profile,
    authBusy,
    authError,
    signIn,
    signOut,
    filters,
    setFilters,
    resetFilters,
    bag,
    deliveryMethod,
    setDeliveryMethod,
    bagTotals,
    addToBag,
    updateBagQty,
    removeFromBag,
    clearBag,
    fitProfile,
    saveFitProfile,
    wishlistIds,
    toggleWishlist,
    orders,
    ordersLoading,
    savedAddress,
    placeOrder,
    quickViewProduct,
    setQuickViewProduct,
    bagOpen,
    setBagOpen,
    fitFinderOpen,
    setFitFinderOpen,
    accountOpen,
    setAccountOpen,
    hubsOpen,
    setHubsOpen,
    products,
    isAdmin,
    adminOpen,
    setAdminOpen,
    createProduct,
    toggleStock,
    toastMessage,
    showToast,
  };

  return (
    <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
  );
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error('useStore must be used inside StoreProvider');
  }
  return ctx;
}
