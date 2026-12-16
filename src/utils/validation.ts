import { ShippingAddress } from '../types/store';

// Synchronized verbatim with firebase-blueprint.json and firestore.rules
export const MIN_FULLNAME_LEN = 2;
export const MAX_FULLNAME_LEN = 120;
export const MIN_PHONE_LEN = 7;
export const MAX_PHONE_LEN = 30;
export const MIN_STREET_LEN = 3;
export const MAX_STREET_LEN = 200;
export const MIN_CITY_LEN = 2;
export const MAX_CITY_LEN = 80;
export const MIN_STATE_LEN = 2;
export const MAX_STATE_LEN = 80;
export const ORDER_NUMBER_PATTERN = /^BLZ-[0-9]{4,8}$/;

export const NIGERIAN_STATES = [
  'Lagos',
  'FCT Abuja',
  'Rivers',
  'Oyo',
  'Kano',
  'Ogun',
  'Enugu',
  'Delta',
  'Edo',
  'Kaduna',
  'Anambra',
  'Akwa Ibom',
] as const;

export interface PickupHub {
  id: string;
  name: string;
  city: string;
  state: string;
  address: string;
  hours: string;
  readyWindow: string;
}

export const PICKUP_HUBS: PickupHub[] = [
  {
    id: 'vi-lagos',
    name: 'Blaze Flagship — Victoria Island',
    city: 'Lagos',
    state: 'Lagos',
    address: '14 Adeola Odeku Street, Victoria Island, Lagos',
    hours: 'Mon–Sat 9:00 AM – 8:00 PM · Sun 12:00 PM – 6:00 PM',
    readyWindow: 'Ready in 2 hours',
  },
  {
    id: 'ikeja-lagos',
    name: 'Blaze Studio — Ikeja GRA',
    city: 'Ikeja',
    state: 'Lagos',
    address: '32 Joel Ogunnaike Street, Ikeja GRA, Lagos',
    hours: 'Mon–Sat 9:00 AM – 7:30 PM',
    readyWindow: 'Ready same day',
  },
  {
    id: 'wuse-abuja',
    name: 'Blaze Lounge — Wuse II',
    city: 'Abuja',
    state: 'FCT Abuja',
    address: '88 Aminu Kano Crescent, Wuse II, Abuja',
    hours: 'Mon–Sat 9:00 AM – 8:00 PM',
    readyWindow: 'Ready in 24 hours',
  },
  {
    id: 'gra-ph',
    name: 'Blaze Hub — New GRA',
    city: 'Port Harcourt',
    state: 'Rivers',
    address: '19 Tombia Extension, New GRA, Port Harcourt',
    hours: 'Mon–Sat 9:30 AM – 7:00 PM',
    readyWindow: 'Ready in 24–48 hours',
  },
  {
    id: 'bodija-ibadan',
    name: 'Blaze Point — Bodija',
    city: 'Ibadan',
    state: 'Oyo',
    address: '7 Awolowo Avenue, Old Bodija, Ibadan',
    hours: 'Mon–Sat 9:30 AM – 6:30 PM',
    readyWindow: 'Ready in 24 hours',
  },
];

export interface AddressValidationResult {
  valid: boolean;
  errors: Partial<Record<keyof ShippingAddress, string>>;
  sanitized: ShippingAddress;
}

export function validateShippingAddress(
  input: ShippingAddress
): AddressValidationResult {
  const sanitized: ShippingAddress = {
    fullName: input.fullName.trim().slice(0, MAX_FULLNAME_LEN),
    phone: input.phone.trim().slice(0, MAX_PHONE_LEN),
    street: input.street.trim().slice(0, MAX_STREET_LEN),
    city: input.city.trim().slice(0, MAX_CITY_LEN),
    state: input.state.trim().slice(0, MAX_STATE_LEN),
  };

  const errors: Partial<Record<keyof ShippingAddress, string>> = {};

  if (sanitized.fullName.length < MIN_FULLNAME_LEN) {
    errors.fullName = `Enter a full name (at least ${MIN_FULLNAME_LEN} characters).`;
  }

  const digitsOnly = sanitized.phone.replace(/\D/g, '');
  if (sanitized.phone.length < MIN_PHONE_LEN || digitsOnly.length < 7) {
    errors.phone = 'Enter a valid Nigerian phone number (e.g. 0803 123 4567).';
  }

  if (sanitized.street.length < MIN_STREET_LEN) {
    errors.street = 'Enter a complete street or pickup address.';
  }

  if (sanitized.city.length < MIN_CITY_LEN) {
    errors.city = 'Enter a delivery city.';
  }

  if (sanitized.state.length < MIN_STATE_LEN) {
    errors.state = 'Select a Nigerian state.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    sanitized,
  };
}

export function generateOrderNumber(): string {
  const numeric = Math.floor(100000 + Math.random() * 899999);
  return `BLZ-${numeric}`;
}
