import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import {
  DeliveryMethod,
  Department,
  FitProfile,
  OrderItem,
  OrderRecord,
  PaymentMethod,
  Product,
  ProductColor,
  ShippingAddress,
  UserProfile,
  VisualVariant,
} from '../types/store';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes('the client is offline')
    ) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
if (typeof window !== 'undefined') {
  void testConnection();
}

export async function signInWithGooglePopup(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  await ensureUserProfile(result.user);
  return result.user;
}

export async function signOutAccount(): Promise<void> {
  await signOut(auth);
}

const inFlightProfileSync = new Map<string, Promise<UserProfile>>();

export function ensureUserProfile(user: User): Promise<UserProfile> {
  const existingPromise = inFlightProfileSync.get(user.uid);
  if (existingPromise) {
    return existingPromise;
  }

  const syncPromise = (async (): Promise<UserProfile> => {
    const userPath = `users/${user.uid}`;
    const ref = doc(db, 'users', user.uid);
    const displayName = (user.displayName || 'Blaze Customer').slice(0, 100);
    const email = (user.email || '').slice(0, 160);
    const photoUrl = user.photoURL ? user.photoURL.slice(0, 1500) : undefined;

    let snap;
    try {
      snap = await getDoc(ref);
    } catch (readError) {
      handleFirestoreError(readError, OperationType.GET, userPath);
    }

    if (!snap.exists()) {
      const payload: Record<string, unknown> = {
        uid: user.uid,
        displayName,
        email,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (photoUrl) {
        payload.photoUrl = photoUrl;
      }
      try {
        await setDoc(ref, payload);
      } catch (writeError) {
        handleFirestoreError(writeError, OperationType.CREATE, userPath);
      }
      return {
        uid: user.uid,
        displayName,
        email,
        photoUrl,
      };
    }

    const data = snap.data();
    return {
      uid: user.uid,
      displayName: String(data.displayName || displayName),
      email: String(data.email || email),
      photoUrl: typeof data.photoUrl === 'string' ? data.photoUrl : photoUrl,
      savedFit: data.savedFit as FitProfile | undefined,
      defaultAddress: data.defaultAddress as ShippingAddress | undefined,
    };
  })().finally(() => {
    inFlightProfileSync.delete(user.uid);
  });

  inFlightProfileSync.set(user.uid, syncPromise);
  return syncPromise;
}

export async function updateUserFitProfile(
  uid: string,
  fit: FitProfile
): Promise<void> {
  const userPath = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      savedFit: fit,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, userPath);
  }
}

export async function updateUserDefaultAddress(
  uid: string,
  address: ShippingAddress
): Promise<void> {
  const userPath = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      defaultAddress: address,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, userPath);
  }
}

export interface CreateOrderInput {
  orderNumber: string;
  items: OrderItem[];
  subtotalNgn: number;
  deliveryFeeNgn: number;
  totalNgn: number;
  deliveryMethod: DeliveryMethod;
  shippingAddress: ShippingAddress;
  paymentMethod: PaymentMethod;
  paymentReference?: string;
  paymentStatus: 'Paid' | 'Pay on Delivery';
  paymentProvider: 'Paystack' | 'Paystack Sandbox' | 'Pay on Delivery';
}

export async function createUserOrder(
  uid: string,
  input: CreateOrderInput
): Promise<OrderRecord> {
  const orderId = input.orderNumber.toLowerCase();
  const orderPath = `users/${uid}/orders/${orderId}`;
  try {
    const cleanItems = input.items.slice(0, 25).map((item) => ({
      productId: item.productId.slice(0, 64),
      name: item.name.slice(0, 140),
      brand: item.brand.slice(0, 80),
      size: item.size.slice(0, 24),
      color: item.color.slice(0, 40),
      quantity: Math.max(1, Math.min(50, Math.round(item.quantity))),
      unitPriceNgn: Math.round(item.unitPriceNgn),
    }));

    const payload: Record<string, unknown> = {
      orderNumber: input.orderNumber,
      userId: uid,
      items: cleanItems,
      subtotalNgn: input.subtotalNgn,
      deliveryFeeNgn: input.deliveryFeeNgn,
      totalNgn: input.totalNgn,
      deliveryMethod: input.deliveryMethod,
      shippingAddress: input.shippingAddress,
      paymentMethod: input.paymentMethod,
      paymentStatus: input.paymentStatus,
      paymentProvider: input.paymentProvider,
      status: 'Confirmed',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (input.paymentReference) {
      payload.paymentReference = input.paymentReference.slice(0, 64);
    }

    await setDoc(doc(db, 'users', uid, 'orders', orderId), payload);

    return {
      id: orderId,
      orderNumber: input.orderNumber,
      userId: uid,
      items: cleanItems,
      subtotalNgn: input.subtotalNgn,
      deliveryFeeNgn: input.deliveryFeeNgn,
      totalNgn: input.totalNgn,
      deliveryMethod: input.deliveryMethod,
      shippingAddress: input.shippingAddress,
      paymentMethod: input.paymentMethod,
      paymentReference: input.paymentReference,
      paymentStatus: input.paymentStatus,
      paymentProvider: input.paymentProvider,
      status: 'Confirmed',
      createdAtIso: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, orderPath);
  }
}

export async function fetchUserOrders(uid: string): Promise<OrderRecord[]> {
  const ordersPath = `users/${uid}/orders`;
  try {
    const q = query(
      collection(db, 'users', uid, 'orders'),
      where('userId', '==', uid),
      limit(50)
    );
    const snap = await getDocs(q);
    const orders: OrderRecord[] = snap.docs.map((d) => {
      const data = d.data();
      const createdAt =
        data.createdAt instanceof Timestamp
          ? data.createdAt.toDate().toISOString()
          : new Date().toISOString();
      return {
        id: d.id,
        orderNumber: String(data.orderNumber || d.id.toUpperCase()),
        userId: String(data.userId || uid),
        items: Array.isArray(data.items) ? (data.items as OrderItem[]) : [],
        subtotalNgn: Number(data.subtotalNgn || 0),
        deliveryFeeNgn: Number(data.deliveryFeeNgn || 0),
        totalNgn: Number(data.totalNgn || 0),
        deliveryMethod:
          data.deliveryMethod === 'Hub Pickup'
            ? 'Hub Pickup'
            : 'Express Delivery',
        shippingAddress: data.shippingAddress as ShippingAddress,
        paymentMethod: (data.paymentMethod || 'Card Payment') as PaymentMethod,
        paymentReference:
          typeof data.paymentReference === 'string'
            ? data.paymentReference
            : undefined,
        paymentStatus:
          data.paymentStatus === 'Paid' ? 'Paid' : 'Pay on Delivery',
        paymentProvider:
          data.paymentProvider === 'Paystack' ||
          data.paymentProvider === 'Paystack Sandbox' ||
          data.paymentProvider === 'Pay on Delivery'
            ? data.paymentProvider
            : undefined,
        status:
          data.status === 'Preparing Dispatch'
            ? 'Preparing Dispatch'
            : 'Confirmed',
        createdAtIso: createdAt,
      };
    });

    return orders.sort(
      (a, b) =>
        new Date(b.createdAtIso).getTime() - new Date(a.createdAtIso).getTime()
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, ordersPath);
  }
}

export async function fetchUserWishlist(uid: string): Promise<string[]> {
  const wishlistPath = `users/${uid}/wishlist`;
  try {
    const q = query(
      collection(db, 'users', uid, 'wishlist'),
      where('userId', '==', uid),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => String(d.data().productId || d.id));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, wishlistPath);
  }
}

export async function setUserWishlistItem(
  uid: string,
  productId: string,
  saved: boolean
): Promise<void> {
  const itemPath = `users/${uid}/wishlist/${productId}`;
  const ref = doc(db, 'users', uid, 'wishlist', productId);
  try {
    if (saved) {
      await setDoc(ref, {
        productId,
        userId: uid,
        addedAt: serverTimestamp(),
      });
    } else {
      await deleteDoc(ref);
    }
  } catch (error) {
    handleFirestoreError(
      error,
      saved ? OperationType.CREATE : OperationType.DELETE,
      itemPath
    );
  }
}

export const ADMIN_EMAILS: readonly string[] = [
  'solomonstg2008@gmail.com',
];

export function isUserAdmin(email?: string | null): boolean {
  if (!email) return false;
  const normalized = email.trim().toLowerCase();
  return ADMIN_EMAILS.some((admin) => admin.toLowerCase() === normalized);
}

export interface CreateProductInput {
  name: string;
  brand: string;
  department: Exclude<Department, 'All'>;
  category: string;
  sizeType: 'apparel' | 'footwear' | 'one-size';
  sizes: string[];
  colors: ProductColor[];
  priceNgn: number;
  compareAtNgn?: number;
  inStock?: boolean;
  stockCount?: number;
  description: string;
  fitNote?: string;
  imageUrl?: string;
  visualVariant?: VisualVariant;
  tag?: 'New Arrival' | 'Limited Run' | 'Best Seller';
}

export async function createFirestoreProduct(
  input: CreateProductInput
): Promise<Product> {
  const cleanName = input.name.trim().slice(0, 140);
  const slug = cleanName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 36);
  const uniqueSuffix = Math.floor(1000 + Math.random() * 9000);
  const productId = `prod_${slug || 'item'}_${uniqueSuffix}`;
  const productPath = `products/${productId}`;

  const cleanSizes = Array.from(
    new Set(
      input.sizes
        .map((s) => s.trim().slice(0, 24))
        .filter((s) => s.length > 0)
    )
  ).slice(0, 20);

  const cleanColors = (input.colors.length > 0
    ? input.colors
    : [{ name: 'Default', hex: '#111113' }]
  )
    .slice(0, 10)
    .map((c) => ({
      name: c.name.trim().slice(0, 40) || 'Standard',
      hex: /^#[0-9A-Fa-f]{3,8}$/.test(c.hex.trim())
        ? c.hex.trim()
        : '#111113',
    }));

  const payload: Record<string, unknown> = {
    id: productId,
    name: cleanName,
    brand: input.brand.trim().slice(0, 80) || 'Blaze Atelier',
    department: input.department,
    category: input.category.trim().slice(0, 60) || 'Essentials',
    sizeType: input.sizeType,
    sizes: cleanSizes.length > 0 ? cleanSizes : ['One Size'],
    colors: cleanColors,
    priceNgn: Math.max(100, Math.round(Number(input.priceNgn) || 100)),
    rating: 5.0,
    reviewCount: 1,
    inStock: input.inStock !== false,
    stockCount: Math.max(0, Math.min(100000, Math.round(Number(input.stockCount) || 15))),
    description:
      input.description.trim().slice(0, 1000) ||
      `${cleanName} curated for the Blaze editorial collection.`,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (typeof input.compareAtNgn === 'number' && input.compareAtNgn > 0) {
    payload.compareAtNgn = Math.round(input.compareAtNgn);
  }
  if (input.fitNote && input.fitNote.trim()) {
    payload.fitNote = input.fitNote.trim().slice(0, 300);
  } else {
    payload.fitNote =
      input.sizeType === 'footwear'
        ? 'Fits true to EU size standard.'
        : 'True to size with modern tailored drape.';
  }
  if (input.imageUrl && input.imageUrl.trim().startsWith('http')) {
    payload.imageUrl = input.imageUrl.trim().slice(0, 500);
  }
  if (input.visualVariant) {
    payload.visualVariant = input.visualVariant;
  }
  if (input.tag) {
    payload.tag = input.tag;
  }
  payload.featuredRank = Date.now();

  try {
    await setDoc(doc(db, 'products', productId), payload);

    return {
      id: productId,
      name: payload.name as string,
      brand: payload.brand as string,
      department: payload.department as Exclude<Department, 'All'>,
      category: payload.category as string,
      sizeType: payload.sizeType as 'apparel' | 'footwear' | 'one-size',
      sizes: payload.sizes as string[],
      colors: payload.colors as ProductColor[],
      priceNgn: payload.priceNgn as number,
      compareAtNgn: payload.compareAtNgn as number | undefined,
      rating: 5.0,
      reviewCount: 1,
      inStock: payload.inStock as boolean,
      stockCount: payload.stockCount as number,
      description: payload.description as string,
      fitNote: payload.fitNote as string,
      imageUrl: payload.imageUrl as string | undefined,
      visualVariant: payload.visualVariant as VisualVariant | undefined,
      tag: payload.tag as 'New Arrival' | 'Limited Run' | 'Best Seller' | undefined,
      featuredRank: 1,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, productPath);
  }
}

export async function updateFirestoreProductStock(
  productId: string,
  inStock: boolean
): Promise<void> {
  const productPath = `products/${productId}`;
  try {
    await updateDoc(doc(db, 'products', productId), {
      inStock,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, productPath);
  }
}

export function subscribeToFirestoreProducts(
  onProducts: (products: Product[]) => void,
  onError?: (err: Error) => void
): () => void {
  const productsQuery = query(collection(db, 'products'), limit(100));
  return onSnapshot(
    productsQuery,
    (snap) => {
      const items: Product[] = snap.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: String(d.id || docSnap.id),
          name: String(d.name || 'Blaze Product'),
          brand: String(d.brand || 'Blaze Atelier'),
          department: d.department as Exclude<Department, 'All'>,
          category: String(d.category || 'Apparel'),
          sizeType: (d.sizeType as 'apparel' | 'footwear' | 'one-size') || 'apparel',
          sizes: Array.isArray(d.sizes) && d.sizes.length > 0 ? d.sizes : ['One Size'],
          colors:
            Array.isArray(d.colors) && d.colors.length > 0
              ? d.colors
              : [{ name: 'Standard', hex: '#111113' }],
          priceNgn: Number(d.priceNgn) || 0,
          compareAtNgn:
            typeof d.compareAtNgn === 'number' ? d.compareAtNgn : undefined,
          rating: typeof d.rating === 'number' ? d.rating : 4.8,
          reviewCount: typeof d.reviewCount === 'number' ? d.reviewCount : 1,
          inStock: d.inStock !== false,
          stockCount: typeof d.stockCount === 'number' ? d.stockCount : 10,
          description: String(d.description || ''),
          fitNote: String(d.fitNote || 'True to size.'),
          imageUrl: typeof d.imageUrl === 'string' ? d.imageUrl : undefined,
          visualVariant: d.visualVariant as VisualVariant | undefined,
          tag: d.tag as 'New Arrival' | 'Limited Run' | 'Best Seller' | undefined,
          featuredRank: typeof d.featuredRank === 'number' ? d.featuredRank : 99,
        };
      });
      onProducts(items);
    },
    (error) => {
      if (onError) {
        onError(error);
      }
      handleFirestoreError(error, OperationType.LIST, 'products');
    }
  );
}
