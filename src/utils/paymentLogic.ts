import type { DeliveryMethod, Product } from '../types/store.ts';

export const AUTHORITATIVE_FREE_DELIVERY_NGN = 75000;
export const AUTHORITATIVE_EXPRESS_FEE_NGN = 4500;
export const PAYMENT_REF_PATTERN = /^BLZ-PAY-[A-Za-z0-9_-]{6,40}$/;

export interface LineItemInput {
  productId: string;
  quantity: number;
}

export interface AuthoritativeTotals {
  subtotalNgn: number;
  deliveryFeeNgn: number;
  totalNgn: number;
  amountKobo: number;
}

export function computeAuthoritativeTotals(
  items: LineItemInput[],
  catalog: Product[],
  deliveryMethod: DeliveryMethod
): AuthoritativeTotals {
  if (!Array.isArray(items) || items.length === 0 || items.length > 25) {
    throw new Error('Order must contain between 1 and 25 items.');
  }

  let subtotalNgn = 0;
  for (const item of items) {
    if (!item || typeof item.productId !== 'string') {
      throw new Error('Invalid product identifier.');
    }
    const qty = Number(item.quantity);
    if (!Number.isInteger(qty) || qty < 1 || qty > 50) {
      throw new Error('Item quantity must be between 1 and 50.');
    }
    const product = catalog.find((p) => p.id === item.productId);
    if (!product) {
      throw new Error(`Unknown product: ${item.productId}`);
    }
    if (!product.inStock) {
      throw new Error(`${product.name} is currently out of stock.`);
    }
    subtotalNgn += Math.round(product.priceNgn) * qty;
  }

  const freeDelivery =
    deliveryMethod === 'Hub Pickup' ||
    subtotalNgn >= AUTHORITATIVE_FREE_DELIVERY_NGN;
  const deliveryFeeNgn = freeDelivery ? 0 : AUTHORITATIVE_EXPRESS_FEE_NGN;
  const totalNgn = subtotalNgn + deliveryFeeNgn;

  return {
    subtotalNgn,
    deliveryFeeNgn,
    totalNgn,
    amountKobo: totalNgn * 100,
  };
}

export type CardBrand = 'Verve' | 'Visa' | 'Mastercard' | 'Card';

export function detectCardBrand(rawNumber: string): CardBrand {
  const digits = rawNumber.replace(/\D/g, '');
  if (/^(506|5078|6500)/.test(digits)) return 'Verve';
  if (/^4/.test(digits)) return 'Visa';
  if (/^(5[1-5]|2[2-7])/.test(digits)) return 'Mastercard';
  return 'Card';
}

export function passesLuhnCheck(rawNumber: string): boolean {
  const digits = rawNumber.replace(/\D/g, '');
  if (digits.length < 13 || digits.length > 19) return false;
  let sum = 0;
  let shouldDouble = false;
  for (let i = digits.length - 1; i >= 0; i -= 1) {
    let digit = Number(digits[i]);
    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    shouldDouble = !shouldDouble;
  }
  return sum % 10 === 0;
}

export interface CardFormInput {
  cardNumber: string;
  expiry: string;
  cvv: string;
}

export interface CardValidationResult {
  valid: boolean;
  errors: Partial<Record<keyof CardFormInput, string>>;
  brand: CardBrand;
  maskedCard: string;
}

export function validateCardFields(input: CardFormInput): CardValidationResult {
  const digits = input.cardNumber.replace(/\D/g, '');
  const brand = detectCardBrand(digits);
  const errors: Partial<Record<keyof CardFormInput, string>> = {};

  if (!passesLuhnCheck(digits)) {
    errors.cardNumber = 'Enter a valid Visa, Mastercard, or Verve card number.';
  }

  const expiryTrim = input.expiry.trim();
  const expMatch = /^(\d{2})\/(\d{2})$/.exec(expiryTrim);
  if (!expMatch) {
    errors.expiry = 'Use MM/YY format.';
  } else {
    const month = Number(expMatch[1]);
    const year = 2000 + Number(expMatch[2]);
    if (month < 1 || month > 12) {
      errors.expiry = 'Enter a valid month (01–12).';
    } else {
      const now = new Date();
      const currentMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
      const expDate = new Date(year, month - 1, 1);
      if (expDate < currentMonthStart) {
        errors.expiry = 'This card has expired.';
      }
    }
  }

  const cvvDigits = input.cvv.replace(/\D/g, '');
  if (cvvDigits.length < 3 || cvvDigits.length > 4) {
    errors.cvv = 'Enter 3 or 4 digit CVV.';
  }

  const last4 = digits.slice(-4) || '0000';
  return {
    valid: Object.keys(errors).length === 0,
    errors,
    brand,
    maskedCard: `${brand} •••• ${last4}`,
  };
}
