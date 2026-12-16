import { FormEvent, useEffect, useState } from 'react';
import {
  ArrowLeft,
  Building2,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  ExternalLink,
  Lock,
  MapPin,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import {
  OrderRecord,
  PaymentMethod,
  ShippingAddress,
} from '../types/store';
import {
  FREE_DELIVERY_THRESHOLD_NGN,
  formatNaira,
} from '../utils/catalogLogic';
import {
  CardFormInput,
  detectCardBrand,
  validateCardFields,
} from '../utils/paymentLogic';
import {
  NIGERIAN_STATES,
  PICKUP_HUBS,
  validateShippingAddress,
} from '../utils/validation';
import { ProductVisual } from './ProductVisual';

type DrawerStage = 'bag' | 'checkout' | 'payment' | 'receipt';

interface GatewayConfig {
  provider: 'Paystack' | 'Paystack Sandbox';
  currency: string;
  liveMode: boolean;
}

interface InitializedPayment {
  mode: 'live_paystack' | 'sandbox';
  provider: 'Paystack' | 'Paystack Sandbox';
  reference: string;
  channel: 'card' | 'bank_transfer';
  authorizationUrl?: string;
  subtotalNgn: number;
  deliveryFeeNgn: number;
  totalNgn: number;
  virtualAccount?: {
    bankName: string;
    accountNumber: string;
    accountName: string;
    amountNgn: number;
    expiresAtIso: string;
  };
}

interface VerifyPaymentResponse {
  verified: boolean;
  reference: string;
  paymentProvider: 'Paystack' | 'Paystack Sandbox';
  paymentStatus: 'Paid';
  channel: string;
  amountNgn: number;
  maskedInstrument: string;
  paidAtIso: string;
}

function formatCardNumberInput(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 19);
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
}

function formatExpiryInput(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

export function BagDrawer() {
  const {
    bag,
    bagOpen,
    setBagOpen,
    deliveryMethod,
    setDeliveryMethod,
    bagTotals,
    updateBagQty,
    removeFromBag,
    savedAddress,
    user,
    placeOrder,
    setAccountOpen,
  } = useStore();

  const [stage, setStage] = useState<DrawerStage>('bag');
  const [selectedHubId, setSelectedHubId] = useState(PICKUP_HUBS[0].id);
  const [paymentMethod, setPaymentMethod] =
    useState<PaymentMethod>('Card Payment');
  const [address, setAddress] = useState<ShippingAddress>({
    fullName: savedAddress?.fullName || user?.displayName || '',
    phone: savedAddress?.phone || '',
    street: savedAddress?.street || '',
    city: savedAddress?.city || 'Lagos',
    state: savedAddress?.state || 'Lagos',
  });
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<keyof ShippingAddress, string>>
  >({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<OrderRecord | null>(
    null
  );

  // Payment Gateway state
  const [gatewayConfig, setGatewayConfig] = useState<GatewayConfig>({
    provider: 'Paystack Sandbox',
    currency: 'NGN',
    liveMode: false,
  });
  const [pendingAddress, setPendingAddress] = useState<ShippingAddress | null>(
    null
  );
  const [paymentIntent, setPaymentIntent] = useState<InitializedPayment | null>(
    null
  );
  const [cardNumber, setCardNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvv, setCvv] = useState('');
  const [cardErrors, setCardErrors] = useState<
    Partial<Record<keyof CardFormInput, string>>
  >({});
  const [copiedAccount, setCopiedAccount] = useState(false);
  const [lastMaskedInstrument, setLastMaskedInstrument] = useState<
    string | null
  >(null);

  useEffect(() => {
    if (savedAddress) {
      setAddress(savedAddress);
    } else if (user?.displayName) {
      setAddress((prev) => ({
        ...prev,
        fullName: prev.fullName || user.displayName || '',
      }));
    }
  }, [savedAddress, user]);

  useEffect(() => {
    if (!bagOpen) return;
    let active = true;
    fetch('/api/payments/config')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: GatewayConfig | null) => {
        if (active && data?.provider) {
          setGatewayConfig(data);
        }
      })
      .catch(() => {
        // Keep default Paystack Sandbox indicator if offline
      });
    return () => {
      active = false;
    };
  }, [bagOpen]);

  const clearTransientCard = () => {
    setCardNumber('');
    setExpiry('');
    setCvv('');
    setCardErrors({});
    setCopiedAccount(false);
  };

  useEffect(() => {
    if (!bagOpen) {
      clearTransientCard();
      setPaymentIntent(null);
      setSubmitError(null);
      if (stage === 'receipt') {
        setStage('bag');
        setConfirmedOrder(null);
        setLastMaskedInstrument(null);
      } else if (stage === 'payment') {
        setStage('checkout');
      }
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setBagOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [bagOpen, setBagOpen, stage]);

  if (!bagOpen) return null;

  const handleCheckoutSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    const activeHub = PICKUP_HUBS.find((h) => h.id === selectedHubId);
    const candidateAddress: ShippingAddress =
      deliveryMethod === 'Hub Pickup' && activeHub
        ? {
            fullName: address.fullName,
            phone: address.phone,
            street: `Pickup Hub: ${activeHub.name} (${activeHub.address})`,
            city: activeHub.city,
            state: activeHub.state,
          }
        : address;

    const validation = validateShippingAddress(candidateAddress);
    if (!validation.valid) {
      setFieldErrors(validation.errors);
      return;
    }

    setFieldErrors({});
    setSubmitting(true);

    try {
      if (paymentMethod === 'Pay on Delivery') {
        const order = await placeOrder({
          shippingAddress: validation.sanitized,
          paymentMethod,
          deliveryMethod,
          paymentStatus: 'Pay on Delivery',
          paymentProvider: 'Pay on Delivery',
        });
        setLastMaskedInstrument(null);
        setConfirmedOrder(order);
        setStage('receipt');
        return;
      }

      const channel =
        paymentMethod === 'Bank Transfer' ? 'bank_transfer' : 'card';

      const initRes = await fetch('/api/payments/initialize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: bag.map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
          })),
          deliveryMethod,
          channel,
          email: user?.email || undefined,
        }),
      });

      const initData = (await initRes.json()) as InitializedPayment & {
        error?: string;
      };

      if (!initRes.ok || !initData.reference) {
        throw new Error(
          initData.error || 'Could not start payment session. Please retry.'
        );
      }

      setPendingAddress(validation.sanitized);
      setPaymentIntent(initData);
      clearTransientCard();
      setStage('payment');
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : 'Unable to continue to payment. Please retry.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyAndComplete = async (e?: FormEvent) => {
    if (e) e.preventDefault();
    if (!paymentIntent || !pendingAddress) return;
    setSubmitError(null);

    if (
      paymentIntent.mode === 'sandbox' &&
      paymentIntent.channel === 'card'
    ) {
      const cardCheck = validateCardFields({ cardNumber, expiry, cvv });
      if (!cardCheck.valid) {
        setCardErrors(cardCheck.errors);
        return;
      }
      setCardErrors({});
    }

    setSubmitting(true);
    try {
      const verifyPayload =
        paymentIntent.mode === 'sandbox' && paymentIntent.channel === 'card'
          ? {
              reference: paymentIntent.reference,
              card: { cardNumber, expiry, cvv },
            }
          : { reference: paymentIntent.reference };

      const verifyRes = await fetch('/api/payments/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(verifyPayload),
      });

      const verifyData = (await verifyRes.json()) as VerifyPaymentResponse & {
        error?: string;
      };

      if (!verifyRes.ok || !verifyData.verified) {
        throw new Error(
          verifyData.error || 'Payment verification failed. Please retry.'
        );
      }

      clearTransientCard();

      const order = await placeOrder({
        shippingAddress: pendingAddress,
        paymentMethod,
        deliveryMethod,
        paymentReference: verifyData.reference,
        paymentStatus: verifyData.paymentStatus,
        paymentProvider: verifyData.paymentProvider,
      });

      setLastMaskedInstrument(verifyData.maskedInstrument || null);
      setPaymentIntent(null);
      setPendingAddress(null);
      setConfirmedOrder(order);
      setStage('receipt');
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : 'Unable to verify payment. Please retry.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyAccountNumber = async (acctNumber: string) => {
    try {
      await navigator.clipboard.writeText(acctNumber);
      setCopiedAccount(true);
      setTimeout(() => setCopiedAccount(false), 2000);
    } catch {
      setCopiedAccount(false);
    }
  };

  const detectedBrand = detectCardBrand(cardNumber);
  const safeAuthorizationUrl =
    paymentIntent?.authorizationUrl &&
    paymentIntent.authorizationUrl.startsWith('https://')
      ? paymentIntent.authorizationUrl
      : null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Shopping Bag and Checkout"
      className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs"
      onClick={() => setBagOpen(false)}
    >
      <div
        className="w-full max-w-lg bg-white h-full flex flex-col shadow-2xl border-l border-black/10"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-black/10 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            {(stage === 'checkout' || stage === 'payment') && (
              <button
                type="button"
                onClick={() => {
                  setSubmitError(null);
                  if (stage === 'payment') {
                    clearTransientCard();
                    setStage('checkout');
                  } else {
                    setStage('bag');
                  }
                }}
                aria-label={
                  stage === 'payment'
                    ? 'Back to shipping details'
                    : 'Back to shopping bag'
                }
                className="w-8 h-8 rounded-lg hover:bg-black/5 flex items-center justify-center cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <h2 className="font-display text-lg font-bold text-[#111113]">
              {stage === 'bag'
                ? `Shopping Bag (${bagTotals.itemCount})`
                : stage === 'checkout'
                  ? 'Express Checkout'
                  : stage === 'payment'
                    ? paymentIntent?.channel === 'bank_transfer'
                      ? 'Bank Transfer'
                      : 'Card Payment'
                    : 'Order Confirmed'}
            </h2>
          </div>

          <button
            type="button"
            onClick={() => setBagOpen(false)}
            aria-label="Close shopping bag"
            className="w-9 h-9 rounded-lg bg-[#F3F2EF] hover:bg-black/10 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        {stage === 'receipt' && confirmedOrder ? (
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            <div className="bg-[#111113] text-white rounded-xl p-6 space-y-3">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#FF4D1C]">
                <CheckCircle2 className="w-4 h-4" />
                <span>
                  {confirmedOrder.status} ·{' '}
                  {confirmedOrder.paymentStatus || 'Confirmed'}
                </span>
              </div>
              <h3 className="font-display text-2xl font-bold">
                Order {confirmedOrder.orderNumber}
              </h3>
              <p className="text-sm text-zinc-300">
                Thank you, {confirmedOrder.shippingAddress.fullName}. Your
                order is confirmed and queued for dispatch.
              </p>
            </div>

            <div className="border border-black/10 rounded-xl p-5 space-y-3 text-sm">
              <p className="font-semibold text-[#111113]">Receipt Summary</p>
              <div className="space-y-2 divide-y divide-black/8">
                {confirmedOrder.items.map((item, idx) => (
                  <div
                    key={`${item.productId}-${idx}`}
                    className="pt-2 first:pt-0 flex justify-between gap-4"
                  >
                    <div>
                      <p className="font-medium text-[#111113]">{item.name}</p>
                      <p className="text-xs text-[#52525B]">
                        {item.size} · {item.color} · Qty {item.quantity}
                      </p>
                    </div>
                    <span className="font-mono-tabular font-semibold">
                      {formatNaira(item.unitPriceNgn * item.quantity)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="pt-3 border-t border-black/10 space-y-1.5 text-xs text-[#52525B]">
                <div className="flex justify-between">
                  <span>Delivery ({confirmedOrder.deliveryMethod})</span>
                  <span className="font-mono-tabular text-[#111113]">
                    {confirmedOrder.deliveryFeeNgn === 0
                      ? 'FREE'
                      : formatNaira(confirmedOrder.deliveryFeeNgn)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Payment Method</span>
                  <span className="text-[#111113]">
                    {confirmedOrder.paymentMethod}
                    {lastMaskedInstrument ? ` · ${lastMaskedInstrument}` : ''}
                  </span>
                </div>
                {confirmedOrder.paymentProvider && (
                  <div className="flex justify-between">
                    <span>Gateway</span>
                    <span className="text-[#111113]">
                      {confirmedOrder.paymentProvider} (
                      {confirmedOrder.paymentStatus})
                    </span>
                  </div>
                )}
                {confirmedOrder.paymentReference && (
                  <div className="flex justify-between">
                    <span>Payment Reference</span>
                    <span className="font-mono-tabular text-[#111113]">
                      {confirmedOrder.paymentReference}
                    </span>
                  </div>
                )}
                <div className="flex justify-between text-sm font-bold text-[#111113] pt-2 border-t border-black/10">
                  <span>
                    {confirmedOrder.paymentStatus === 'Paid'
                      ? 'Total Paid'
                      : 'Total Due on Delivery'}
                  </span>
                  <span className="font-mono-tabular">
                    {formatNaira(confirmedOrder.totalNgn)}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setBagOpen(false);
                  setStage('bag');
                  setAccountOpen(true);
                }}
                className="w-full h-11 bg-[#111113] hover:bg-[#FF4D1C] text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
              >
                View in Order History
              </button>
              <button
                type="button"
                onClick={() => {
                  setBagOpen(false);
                  setStage('bag');
                }}
                className="w-full h-11 border border-black/15 text-sm font-medium text-[#111113] rounded-lg hover:bg-black/5 transition-colors cursor-pointer"
              >
                Continue Shopping
              </button>
            </div>
          </div>
        ) : bag.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-[#F3F2EF] flex items-center justify-center text-[#52525B]">
              <ShoppingBag className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <p className="font-display text-lg font-bold text-[#111113]">
                Your Blaze bag is empty
              </p>
              <p className="text-sm text-[#52525B] max-w-xs">
                Add apparel, sneakers, or tech essentials. Orders over ₦75,000
                ship free nationwide.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setBagOpen(false)}
              className="px-5 py-2.5 bg-[#111113] text-white text-sm font-semibold rounded-lg hover:bg-[#FF4D1C] transition-colors cursor-pointer"
            >
              Browse Storefront
            </button>
          </div>
        ) : stage === 'bag' ? (
          <>
            {/* Free Delivery Progress */}
            <div className="px-6 py-3.5 bg-[#FAFAFA] border-b border-black/10 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[#111113]">
                  {bagTotals.subtotalNgn >= FREE_DELIVERY_THRESHOLD_NGN
                    ? 'You unlocked Free Express Delivery'
                    : `Add ${formatNaira(bagTotals.remainingForFreeDeliveryNgn)} more for Free Express Delivery`}
                </span>
                <span className="font-mono-tabular text-[#52525B]">
                  {bagTotals.freeDeliveryProgressPct}%
                </span>
              </div>
              <div className="h-1.5 w-full bg-black/10 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#FF4D1C] transition-all duration-300"
                  style={{ width: `${bagTotals.freeDeliveryProgressPct}%` }}
                />
              </div>
            </div>

            {/* Line Items */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {bag.map((item) => (
                <div
                  key={item.id}
                  className="flex gap-4 pb-4 border-b border-black/10 last:border-b-0"
                >
                  <div className="w-20 h-20 rounded-lg overflow-hidden bg-[#F3F2EF] shrink-0">
                    <ProductVisual
                      name={item.name}
                      brand={item.brand}
                      imageUrl={item.imageUrl}
                      visualVariant={item.visualVariant}
                    />
                  </div>
                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs text-[#52525B] truncate">
                          {item.brand}
                        </p>
                        <p className="text-sm font-semibold text-[#111113] truncate">
                          {item.name}
                        </p>
                        <p className="text-xs text-[#52525B] mt-0.5">
                          {item.size} · {item.color}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFromBag(item.id)}
                        aria-label={`Remove ${item.name} from bag`}
                        className="text-[#52525B] hover:text-[#FF4D1C] p-1 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="flex items-center justify-between gap-2 mt-2">
                      <div className="h-8 inline-flex items-center border border-black/15 rounded-md">
                        <button
                          type="button"
                          onClick={() => updateBagQty(item.id, -1)}
                          aria-label={`Decrease quantity of ${item.name}`}
                          className="w-7 h-full flex items-center justify-center hover:bg-black/5 cursor-pointer"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-7 text-center text-xs font-mono-tabular font-semibold">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateBagQty(item.id, 1)}
                          aria-label={`Increase quantity of ${item.name}`}
                          className="w-7 h-full flex items-center justify-center hover:bg-black/5 cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                      <span className="font-mono-tabular text-sm font-semibold text-[#111113]">
                        {formatNaira(item.unitPriceNgn * item.quantity)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Footer Totals & Checkout CTA */}
            <div className="p-6 border-t border-black/10 bg-[#FAFAFA] space-y-4">
              <div className="space-y-1.5 text-sm">
                <div className="flex justify-between text-[#52525B]">
                  <span>Subtotal</span>
                  <span className="font-mono-tabular text-[#111113] font-medium">
                    {formatNaira(bagTotals.subtotalNgn)}
                  </span>
                </div>
                <div className="flex justify-between text-[#52525B]">
                  <span>Estimated Delivery</span>
                  <span className="font-mono-tabular text-[#111113] font-medium">
                    {bagTotals.deliveryFeeNgn === 0
                      ? 'FREE'
                      : formatNaira(bagTotals.deliveryFeeNgn)}
                  </span>
                </div>
                <div className="flex justify-between text-base font-bold text-[#111113] pt-2 border-t border-black/10">
                  <span>Total</span>
                  <span className="font-mono-tabular">
                    {formatNaira(bagTotals.totalNgn)}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setStage('checkout')}
                className="w-full h-12 bg-[#FF4D1C] hover:bg-[#E03E10] text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
              >
                Proceed to Checkout
              </button>
            </div>
          </>
        ) : stage === 'payment' && paymentIntent ? (
          /* Payment Gateway Stage (Card Payment / Bank Transfer / Live Paystack) */
          <div className="flex-1 overflow-y-auto p-6 space-y-5">
            {/* Gateway Summary Banner */}
            <div className="bg-[#111113] text-white rounded-xl p-5 space-y-2">
              <div className="flex items-center justify-between text-xs text-zinc-300">
                <span className="inline-flex items-center gap-1.5 font-semibold text-white">
                  <Lock className="w-3.5 h-3.5 text-[#FF4D1C]" />
                  <span>{paymentIntent.provider}</span>
                </span>
                <span className="font-mono-tabular">
                  {paymentIntent.reference}
                </span>
              </div>
              <div className="flex items-baseline justify-between pt-1">
                <span className="text-xs text-zinc-400">Authoritative Total</span>
                <span className="font-mono-tabular text-2xl font-bold">
                  {formatNaira(paymentIntent.totalNgn)}
                </span>
              </div>
            </div>

            {paymentIntent.mode === 'live_paystack' ? (
              <div className="border border-black/10 rounded-xl p-5 space-y-4 bg-[#FAFAFA]">
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-[#111113]">
                    Complete Checkout on Paystack
                  </p>
                  <p className="text-xs text-[#52525B] leading-relaxed">
                    Open the secure Paystack hosted window to complete your{' '}
                    {paymentIntent.channel === 'bank_transfer'
                      ? 'bank transfer'
                      : 'card payment'}
                    , then return here to verify and issue your receipt.
                  </p>
                </div>

                {safeAuthorizationUrl && (
                  <a
                    href={safeAuthorizationUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full h-11 bg-[#111113] hover:bg-[#FF4D1C] text-white text-sm font-semibold rounded-lg inline-flex items-center justify-center gap-2 transition-colors"
                  >
                    <span>Open Paystack Checkout</span>
                    <ExternalLink className="w-4 h-4" />
                  </a>
                )}

                {submitError && (
                  <p className="text-xs text-[#E03E10] font-medium">
                    {submitError}
                  </p>
                )}

                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void handleVerifyAndComplete()}
                  className="w-full h-12 bg-[#FF4D1C] hover:bg-[#E03E10] text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                >
                  {submitting
                    ? 'Verifying with Paystack...'
                    : `Verify Payment · ${formatNaira(paymentIntent.totalNgn)}`}
                </button>
              </div>
            ) : paymentIntent.channel === 'card' ? (
              <form
                onSubmit={(e) => void handleVerifyAndComplete(e)}
                className="space-y-4"
                noValidate
              >
                <div className="border border-black/10 rounded-xl p-5 space-y-4 bg-[#FAFAFA]">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <CreditCard className="w-4 h-4 text-[#FF4D1C]" />
                      <span className="text-sm font-semibold text-[#111113]">
                        Debit / Credit Card
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setCardNumber('4111 1111 1111 1111');
                        setExpiry('12/28');
                        setCvv('408');
                        setCardErrors({});
                        setSubmitError(null);
                      }}
                      className="text-xs font-semibold text-[#FF4D1C] hover:underline cursor-pointer"
                    >
                      Fill Test Visa
                    </button>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label
                        htmlFor="card-number"
                        className="block text-xs font-semibold text-[#111113]"
                      >
                        Card Number
                      </label>
                      {cardNumber.replace(/\D/g, '').length > 0 && (
                        <span className="text-xs font-semibold text-[#52525B]">
                          {detectedBrand}
                        </span>
                      )}
                    </div>
                    <input
                      id="card-number"
                      type="text"
                      inputMode="numeric"
                      autoComplete="cc-number"
                      value={cardNumber}
                      onChange={(e) =>
                        setCardNumber(formatCardNumberInput(e.target.value))
                      }
                      placeholder="4111 1111 1111 1111"
                      className="w-full h-11 px-3 text-sm font-mono-tabular bg-white border border-black/15 rounded-lg focus:outline-none focus:border-[#FF4D1C]"
                    />
                    {cardErrors.cardNumber && (
                      <p className="text-xs text-[#E03E10] mt-1">
                        {cardErrors.cardNumber}
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="card-expiry"
                        className="block text-xs font-semibold text-[#111113] mb-1"
                      >
                        Expiry Date
                      </label>
                      <input
                        id="card-expiry"
                        type="text"
                        inputMode="numeric"
                        autoComplete="cc-exp"
                        value={expiry}
                        onChange={(e) =>
                          setExpiry(formatExpiryInput(e.target.value))
                        }
                        placeholder="MM/YY"
                        className="w-full h-11 px-3 text-sm font-mono-tabular bg-white border border-black/15 rounded-lg focus:outline-none focus:border-[#FF4D1C]"
                      />
                      {cardErrors.expiry && (
                        <p className="text-xs text-[#E03E10] mt-1">
                          {cardErrors.expiry}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="card-cvv"
                        className="block text-xs font-semibold text-[#111113] mb-1"
                      >
                        CVV
                      </label>
                      <input
                        id="card-cvv"
                        type="password"
                        inputMode="numeric"
                        autoComplete="cc-csc"
                        maxLength={4}
                        value={cvv}
                        onChange={(e) =>
                          setCvv(e.target.value.replace(/\D/g, '').slice(0, 4))
                        }
                        placeholder="408"
                        className="w-full h-11 px-3 text-sm font-mono-tabular bg-white border border-black/15 rounded-lg focus:outline-none focus:border-[#FF4D1C]"
                      />
                      {cardErrors.cvv && (
                        <p className="text-xs text-[#E03E10] mt-1">
                          {cardErrors.cvv}
                        </p>
                      )}
                    </div>
                  </div>

                  <p className="text-[11px] text-[#52525B]">
                    Supports Verve, Visa, and Mastercard in Naira (NGN). Raw
                    card digits are verified once and never stored.
                  </p>
                </div>

                {submitError && (
                  <p className="text-xs text-[#E03E10] font-medium">
                    {submitError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full h-12 bg-[#FF4D1C] hover:bg-[#E03E10] text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                >
                  {submitting
                    ? 'Authorizing Card...'
                    : `Pay ${formatNaira(paymentIntent.totalNgn)}`}
                </button>
              </form>
            ) : (
              /* Bank Transfer Sandbox Account Details */
              <div className="space-y-4">
                <div className="border border-black/10 rounded-xl p-5 space-y-4 bg-[#FAFAFA]">
                  <div className="flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-[#FF4D1C]" />
                    <span className="text-sm font-semibold text-[#111113]">
                      Transfer Exact Naira Amount
                    </span>
                  </div>

                  {paymentIntent.virtualAccount && (
                    <div className="space-y-3 bg-white border border-black/10 rounded-lg p-4 text-sm">
                      <div className="flex justify-between gap-3">
                        <span className="text-xs text-[#52525B]">Bank</span>
                        <span className="font-semibold text-[#111113]">
                          {paymentIntent.virtualAccount.bankName}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-3">
                        <span className="text-xs text-[#52525B]">
                          Account Number
                        </span>
                        <div className="flex items-center gap-2">
                          <span className="font-mono-tabular text-base font-bold text-[#111113]">
                            {paymentIntent.virtualAccount.accountNumber}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              void handleCopyAccountNumber(
                                paymentIntent.virtualAccount!.accountNumber
                              )
                            }
                            aria-label="Copy bank account number"
                            className="p-1.5 rounded-md bg-[#F3F2EF] hover:bg-black/10 text-[#111113] cursor-pointer"
                          >
                            {copiedAccount ? (
                              <Check className="w-3.5 h-3.5 text-emerald-700" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </div>

                      <div className="flex justify-between gap-3">
                        <span className="text-xs text-[#52525B]">
                          Account Name
                        </span>
                        <span className="font-medium text-[#111113]">
                          {paymentIntent.virtualAccount.accountName}
                        </span>
                      </div>

                      <div className="flex justify-between gap-3 pt-2 border-t border-black/8">
                        <span className="text-xs text-[#52525B]">
                          Exact Transfer Amount
                        </span>
                        <span className="font-mono-tabular font-bold text-[#FF4D1C]">
                          {formatNaira(paymentIntent.virtualAccount.amountNgn)}
                        </span>
                      </div>
                    </div>
                  )}

                  <p className="text-xs text-[#52525B] leading-relaxed">
                    Send the exact amount above from any Nigerian bank app or
                    USSD, then click verify below to confirm your order receipt.
                  </p>
                </div>

                {submitError && (
                  <p className="text-xs text-[#E03E10] font-medium">
                    {submitError}
                  </p>
                )}

                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void handleVerifyAndComplete()}
                  className="w-full h-12 bg-[#FF4D1C] hover:bg-[#E03E10] text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                >
                  {submitting
                    ? 'Verifying Bank Transfer...'
                    : "I've Sent the Transfer · Verify Payment"}
                </button>
              </div>
            )}
          </div>
        ) : (
          /* Checkout Form Stage */
          <form
            onSubmit={handleCheckoutSubmit}
            className="flex-1 overflow-y-auto p-6 space-y-5"
            noValidate
          >
            {/* Fulfillment Mode */}
            <div className="space-y-2">
              <p className="text-xs font-semibold text-[#111113]">
                Fulfillment Method
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setDeliveryMethod('Express Delivery')}
                  className={`p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                    deliveryMethod === 'Express Delivery'
                      ? 'border-[#111113] bg-[#111113] text-white'
                      : 'border-black/15 bg-white text-[#111113]'
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-xs font-semibold">
                    <Truck className="w-3.5 h-3.5" />
                    <span>Express Delivery</span>
                  </div>
                  <p className="text-[11px] opacity-80 mt-1">
                    {bagTotals.subtotalNgn >= FREE_DELIVERY_THRESHOLD_NGN
                      ? 'Free over ₦75,000'
                      : '₦4,500 nationwide'}
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setDeliveryMethod('Hub Pickup')}
                  className={`p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                    deliveryMethod === 'Hub Pickup'
                      ? 'border-[#111113] bg-[#111113] text-white'
                      : 'border-black/15 bg-white text-[#111113]'
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-xs font-semibold">
                    <MapPin className="w-3.5 h-3.5" />
                    <span>Hub Pickup</span>
                  </div>
                  <p className="text-[11px] opacity-80 mt-1">
                    Always Free · 5 Hubs
                  </p>
                </button>
              </div>
            </div>

            {deliveryMethod === 'Hub Pickup' && (
              <div className="space-y-1.5">
                <label
                  htmlFor="pickup-hub"
                  className="block text-xs font-semibold text-[#111113]"
                >
                  Select Pickup Hub
                </label>
                <select
                  id="pickup-hub"
                  value={selectedHubId}
                  onChange={(e) => setSelectedHubId(e.target.value)}
                  className="w-full h-11 px-3 text-sm bg-[#FAFAFA] border border-black/15 rounded-lg focus:outline-none focus:border-[#FF4D1C]"
                >
                  {PICKUP_HUBS.map((hub) => (
                    <option key={hub.id} value={hub.id}>
                      {hub.name} ({hub.readyWindow})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Contact & Shipping Inputs */}
            <div className="space-y-3">
              <div>
                <label
                  htmlFor="checkout-name"
                  className="block text-xs font-semibold text-[#111113] mb-1"
                >
                  Full Name
                </label>
                <input
                  id="checkout-name"
                  type="text"
                  value={address.fullName}
                  onChange={(e) =>
                    setAddress((prev) => ({ ...prev, fullName: e.target.value }))
                  }
                  placeholder="e.g. Chidi Okonkwo"
                  className="w-full h-10 px-3 text-sm bg-[#FAFAFA] border border-black/15 rounded-lg focus:outline-none focus:border-[#FF4D1C]"
                />
                {fieldErrors.fullName && (
                  <p className="text-xs text-[#E03E10] mt-1">
                    {fieldErrors.fullName}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="checkout-phone"
                  className="block text-xs font-semibold text-[#111113] mb-1"
                >
                  Phone Number
                </label>
                <input
                  id="checkout-phone"
                  type="tel"
                  value={address.phone}
                  onChange={(e) =>
                    setAddress((prev) => ({ ...prev, phone: e.target.value }))
                  }
                  placeholder="+234 803 123 4567"
                  className="w-full h-10 px-3 text-sm bg-[#FAFAFA] border border-black/15 rounded-lg focus:outline-none focus:border-[#FF4D1C]"
                />
                {fieldErrors.phone && (
                  <p className="text-xs text-[#E03E10] mt-1">
                    {fieldErrors.phone}
                  </p>
                )}
              </div>

              {deliveryMethod === 'Express Delivery' && (
                <>
                  <div>
                    <label
                      htmlFor="checkout-street"
                      className="block text-xs font-semibold text-[#111113] mb-1"
                    >
                      Street Address
                    </label>
                    <input
                      id="checkout-street"
                      type="text"
                      value={address.street}
                      onChange={(e) =>
                        setAddress((prev) => ({
                          ...prev,
                          street: e.target.value,
                        }))
                      }
                      placeholder="14 Admiralty Way, Lekki Phase 1"
                      className="w-full h-10 px-3 text-sm bg-[#FAFAFA] border border-black/15 rounded-lg focus:outline-none focus:border-[#FF4D1C]"
                    />
                    {fieldErrors.street && (
                      <p className="text-xs text-[#E03E10] mt-1">
                        {fieldErrors.street}
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="checkout-city"
                        className="block text-xs font-semibold text-[#111113] mb-1"
                      >
                        City
                      </label>
                      <input
                        id="checkout-city"
                        type="text"
                        value={address.city}
                        onChange={(e) =>
                          setAddress((prev) => ({
                            ...prev,
                            city: e.target.value,
                          }))
                        }
                        placeholder="Lagos"
                        className="w-full h-10 px-3 text-sm bg-[#FAFAFA] border border-black/15 rounded-lg focus:outline-none focus:border-[#FF4D1C]"
                      />
                      {fieldErrors.city && (
                        <p className="text-xs text-[#E03E10] mt-1">
                          {fieldErrors.city}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="checkout-state"
                        className="block text-xs font-semibold text-[#111113] mb-1"
                      >
                        State
                      </label>
                      <select
                        id="checkout-state"
                        value={address.state}
                        onChange={(e) =>
                          setAddress((prev) => ({
                            ...prev,
                            state: e.target.value,
                          }))
                        }
                        className="w-full h-10 px-3 text-sm bg-[#FAFAFA] border border-black/15 rounded-lg focus:outline-none focus:border-[#FF4D1C]"
                      >
                        {NIGERIAN_STATES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Payment Method */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-[#111113]">
                  Payment Method
                </p>
                <span className="text-[11px] font-medium text-[#52525B]">
                  Powered by {gatewayConfig.provider}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    'Card Payment',
                    'Bank Transfer',
                    'Pay on Delivery',
                  ] as PaymentMethod[]
                ).map((method) => (
                  <button
                    key={method}
                    type="button"
                    onClick={() => setPaymentMethod(method)}
                    className={`py-2.5 px-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                      paymentMethod === method
                        ? 'bg-[#111113] text-white border-[#111113]'
                        : 'bg-[#FAFAFA] text-[#111113] border-black/15'
                    }`}
                  >
                    {method}
                  </button>
                ))}
              </div>
            </div>

            {!user && (
              <p className="text-xs text-[#52525B] bg-[#F3F2EF] p-3 rounded-lg">
                Checking out as guest — receipts save locally. Sign in via{' '}
                <strong>Account</strong> to sync orders to the cloud.
              </p>
            )}

            {submitError && (
              <p className="text-xs text-[#E03E10] font-medium">
                {submitError}
              </p>
            )}

            <div className="pt-3 border-t border-black/10 space-y-3">
              <div className="flex justify-between text-sm font-bold text-[#111113]">
                <span>Order Total</span>
                <span className="font-mono-tabular">
                  {formatNaira(bagTotals.totalNgn)}
                </span>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full h-12 bg-[#FF4D1C] hover:bg-[#E03E10] text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer disabled:opacity-50"
              >
                {submitting
                  ? 'Initializing Payment...'
                  : paymentMethod === 'Pay on Delivery'
                    ? `Confirm Order · ${formatNaira(bagTotals.totalNgn)}`
                    : `Continue to Payment · ${formatNaira(bagTotals.totalNgn)}`}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
