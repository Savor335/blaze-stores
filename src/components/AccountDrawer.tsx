import { useEffect, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Heart,
  LogIn,
  LogOut,
  Package,
  Ruler,
  ShieldCheck,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatNaira } from '../utils/catalogLogic';
import { ProductVisual } from './ProductVisual';

export function AccountDrawer() {
  const {
    accountOpen,
    setAccountOpen,
    user,
    authBusy,
    authError,
    signIn,
    signOut,
    fitProfile,
    setFitFinderOpen,
    orders,
    ordersLoading,
    wishlistIds,
    toggleWishlist,
    setQuickViewProduct,
    products,
    isAdmin,
    setAdminOpen,
  } = useStore();

  const [activeTab, setActiveTab] = useState<'orders' | 'wishlist'>('orders');
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);

  useEffect(() => {
    if (!accountOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAccountOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [accountOpen, setAccountOpen]);

  if (!accountOpen) return null;

  const wishlistProducts = products.filter((p) =>
    wishlistIds.includes(p.id)
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Customer Account and Order History"
      className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs"
      onClick={() => setAccountOpen(false)}
    >
      <div
        className="w-full max-w-lg bg-white h-full flex flex-col shadow-2xl border-l border-black/10"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-black/10 flex items-center justify-between gap-4">
          <h2 className="font-display text-lg font-bold text-[#111113]">
            Blaze Account
          </h2>
          <button
            type="button"
            onClick={() => setAccountOpen(false)}
            aria-label="Close account drawer"
            className="w-9 h-9 rounded-lg bg-[#F3F2EF] hover:bg-black/10 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Identity Card */}
          <div className="bg-[#111113] text-white rounded-xl p-5 space-y-4">
            {user ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    {user.photoURL ? (
                      <img
                        src={user.photoURL}
                        alt={user.displayName || 'Customer avatar'}
                        referrerPolicy="no-referrer"
                        className="w-11 h-11 rounded-full object-cover border border-white/20 shrink-0"
                      />
                    ) : (
                      <div className="w-11 h-11 rounded-full bg-[#FF4D1C] flex items-center justify-center shrink-0">
                        <User className="w-5 h-5" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-sm font-semibold truncate">
                        {user.displayName || 'Blaze Member'}
                      </p>
                      <p className="text-xs text-zinc-400 truncate">
                        {user.email}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={authBusy}
                    onClick={() => void signOut()}
                    className="px-3 py-2 text-xs font-medium bg-white/10 hover:bg-white/20 rounded-lg inline-flex items-center gap-1.5 transition-colors shrink-0 cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Sign Out</span>
                  </button>
                </div>

                {isAdmin && (
                  <div className="pt-3 border-t border-white/10 flex items-center justify-between">
                    <div className="flex items-center gap-2 text-xs text-[#FF8566]">
                      <ShieldCheck className="w-4 h-4 text-[#FF4D1C]" />
                      <span className="font-semibold uppercase tracking-wider text-[11px]">Blaze Admin Active</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setAccountOpen(false);
                        setAdminOpen(true);
                      }}
                      className="px-3 py-1.5 text-xs font-bold bg-[#FF4D1C] hover:bg-[#E03E10] text-white rounded-lg inline-flex items-center gap-1 transition-colors cursor-pointer shadow-sm"
                    >
                      Admin Studio
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                <div className="space-y-1">
                  <p className="text-sm font-semibold">
                    Sign in to sync orders &amp; fit profile
                  </p>
                  <p className="text-xs text-zinc-400 leading-relaxed">
                    Access your Naira order receipts, saved sizes, and wishlist
                    across any device.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={() => void signIn()}
                  className="w-full h-10 bg-[#FF4D1C] hover:bg-[#E03E10] text-white text-sm font-semibold rounded-lg inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
                >
                  <LogIn className="w-4 h-4" />
                  <span>
                    {authBusy ? 'Connecting Google...' : 'Continue with Google'}
                  </span>
                </button>
                {authError && (
                  <p className="text-xs text-[#FF4D1C]">{authError}</p>
                )}
              </div>
            )}
          </div>

          {/* Saved Fit Profile Summary */}
          <div className="border border-black/10 rounded-xl p-4 flex items-center justify-between gap-4 bg-[#FAFAFA]">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-white border border-black/10 flex items-center justify-center text-[#FF4D1C]">
                <Ruler className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-semibold text-[#111113]">
                  Saved Fit Profile
                </p>
                <p className="text-xs text-[#52525B]">
                  {fitProfile
                    ? `${fitProfile.apparelSize} Apparel · ${fitProfile.shoeSize} · ${fitProfile.fitPreference}`
                    : 'Not calibrated yet'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setAccountOpen(false);
                setFitFinderOpen(true);
              }}
              className="px-3 py-1.5 text-xs font-semibold bg-white border border-black/15 rounded-lg hover:border-[#FF4D1C] transition-colors cursor-pointer"
            >
              {fitProfile ? 'Update' : 'Calibrate'}
            </button>
          </div>

          {/* Orders & Wishlist Tabs */}
          <div className="space-y-4">
            <div
              role="tablist"
              aria-label="Account sections"
              className="grid grid-cols-2 gap-1 p-1 bg-[#F3F2EF] rounded-xl"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'orders'}
                onClick={() => setActiveTab('orders')}
                className={`py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  activeTab === 'orders'
                    ? 'bg-white text-[#111113] shadow-xs'
                    : 'text-[#52525B]'
                }`}
              >
                Order History ({orders.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'wishlist'}
                onClick={() => setActiveTab('wishlist')}
                className={`py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  activeTab === 'wishlist'
                    ? 'bg-white text-[#111113] shadow-xs'
                    : 'text-[#52525B]'
                }`}
              >
                Wishlist ({wishlistProducts.length})
              </button>
            </div>

            {activeTab === 'orders' ? (
              ordersLoading ? (
                <div className="py-10 text-center text-sm text-[#52525B]">
                  Loading your orders...
                </div>
              ) : orders.length === 0 ? (
                <div className="border border-black/10 rounded-xl p-8 text-center space-y-2">
                  <Package className="w-6 h-6 mx-auto text-[#52525B]" />
                  <p className="text-sm font-semibold text-[#111113]">
                    No orders yet
                  </p>
                  <p className="text-xs text-[#52525B]">
                    Completed checkouts will appear here with itemized Naira
                    receipts.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {orders.map((order) => {
                    const isExpanded = expandedOrderId === order.id;
                    const dateLabel = new Date(
                      order.createdAtIso
                    ).toLocaleDateString('en-NG', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    });

                    return (
                      <div
                        key={order.id}
                        className="border border-black/10 rounded-xl overflow-hidden bg-white"
                      >
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedOrderId(isExpanded ? null : order.id)
                          }
                          className="w-full p-4 text-left flex items-center justify-between gap-3 hover:bg-[#FAFAFA] transition-colors cursor-pointer"
                        >
                          <div>
                            <div className="flex items-center gap-2 text-xs flex-wrap">
                              <span className="font-mono-tabular font-bold text-[#111113]">
                                {order.orderNumber}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="text-[#52525B]">{dateLabel}</span>
                              {order.paymentStatus && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span
                                    className={`font-semibold ${
                                      order.paymentStatus === 'Paid'
                                        ? 'text-emerald-700'
                                        : 'text-[#52525B]'
                                    }`}
                                  >
                                    {order.paymentStatus}
                                  </span>
                                </>
                              )}
                            </div>
                            <p className="text-xs text-[#52525B] mt-1">
                              {order.status} · {order.deliveryMethod} ·{' '}
                              {(() => {
                                const count = order.items.reduce(
                                  (sum, i) => sum + i.quantity,
                                  0
                                );
                                return `${count} ${count === 1 ? 'item' : 'items'}`;
                              })()}
                            </p>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <span className="font-mono-tabular text-sm font-bold text-[#111113]">
                              {formatNaira(order.totalNgn)}
                            </span>
                            {isExpanded ? (
                              <ChevronUp className="w-4 h-4 text-[#52525B]" />
                            ) : (
                              <ChevronDown className="w-4 h-4 text-[#52525B]" />
                            )}
                          </div>
                        </button>

                        {isExpanded && (
                          <div className="px-4 pb-4 pt-2 border-t border-black/8 bg-[#FAFAFA] space-y-2.5 text-xs">
                            {order.items.map((item, idx) => (
                              <div
                                key={`${item.productId}-${idx}`}
                                className="flex justify-between gap-3"
                              >
                                <span className="text-[#111113]">
                                  {item.quantity}x {item.name} ({item.size},{' '}
                                  {item.color})
                                </span>
                                <span className="font-mono-tabular font-medium shrink-0">
                                  {formatNaira(
                                    item.unitPriceNgn * item.quantity
                                  )}
                                </span>
                              </div>
                            ))}
                            <div className="pt-2 border-t border-black/10 text-[#52525B] space-y-1">
                              <p>
                                Deliver to: {order.shippingAddress.fullName} ·{' '}
                                {order.shippingAddress.street},{' '}
                                {order.shippingAddress.city},{' '}
                                {order.shippingAddress.state}
                              </p>
                              <p>
                                Payment: {order.paymentMethod}
                                {order.paymentProvider
                                  ? ` (${order.paymentProvider})`
                                  : ''}
                                {order.paymentStatus
                                  ? ` · ${order.paymentStatus}`
                                  : ''}
                              </p>
                              {order.paymentReference && (
                                <p className="font-mono-tabular text-[#111113]">
                                  Ref: {order.paymentReference}
                                </p>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )
            ) : wishlistProducts.length === 0 ? (
              <div className="border border-black/10 rounded-xl p-8 text-center space-y-2">
                <Heart className="w-6 h-6 mx-auto text-[#52525B]" />
                <p className="text-sm font-semibold text-[#111113]">
                  Your wishlist is empty
                </p>
                <p className="text-xs text-[#52525B]">
                  Tap the heart icon on any product to save it here for later.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {wishlistProducts.map((product) => (
                  <div
                    key={product.id}
                    className="border border-black/10 rounded-xl p-3 flex items-center gap-3"
                  >
                    <div className="w-16 h-16 rounded-lg overflow-hidden bg-[#F3F2EF] shrink-0">
                      <ProductVisual
                        name={product.name}
                        brand={product.brand}
                        imageUrl={product.imageUrl}
                        visualVariant={product.visualVariant}
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs text-[#52525B] truncate">
                        {product.brand}
                      </p>
                      <p className="text-sm font-semibold text-[#111113] truncate">
                        {product.name}
                      </p>
                      <p className="font-mono-tabular text-xs font-semibold text-[#111113] mt-0.5">
                        {formatNaira(product.priceNgn)}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setAccountOpen(false);
                          setQuickViewProduct(product);
                        }}
                        className="px-3 py-1.5 text-xs font-semibold bg-[#111113] text-white rounded-lg hover:bg-[#FF4D1C] transition-colors cursor-pointer"
                      >
                        Select
                      </button>
                      <button
                        type="button"
                        onClick={() => void toggleWishlist(product.id)}
                        aria-label={`Remove ${product.name} from wishlist`}
                        className="p-2 text-[#52525B] hover:text-[#FF4D1C] cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
