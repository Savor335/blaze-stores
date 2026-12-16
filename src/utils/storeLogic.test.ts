import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateBagTotals,
  EXPRESS_DELIVERY_FEE_NGN,
  filterAndSortProducts,
  formatNaira,
  FREE_DELIVERY_THRESHOLD_NGN,
} from './catalogLogic';
import { calculateApparelFit, calculateShoeFit } from './fitFinder';
import {
  generateOrderNumber,
  ORDER_NUMBER_PATTERN,
  validateShippingAddress,
} from './validation';
import { Product } from '../types/store';

const sampleProducts: Product[] = [
  {
    id: 'p1',
    name: 'Ember Knit Runner',
    brand: 'Strata Athletics',
    department: 'Sports',
    category: 'Running Shoes',
    sizeType: 'footwear',
    sizes: ['EU 41', 'EU 42', 'EU 43'],
    colors: [{ name: 'Obsidian / Ember', hex: '#111113' }],
    priceNgn: 68500,
    rating: 4.9,
    reviewCount: 120,
    inStock: true,
    stockCount: 14,
    description: 'Lightweight knit performance sneaker.',
    fitNote: 'True to EU size.',
    featuredRank: 1,
  },
  {
    id: 'p2',
    name: 'Obsidian Linen Overshirt',
    brand: 'Kora Atelier',
    department: 'Men',
    category: 'Shirts',
    sizeType: 'apparel',
    sizes: ['M', 'L', 'XL'],
    colors: [{ name: 'Obsidian', hex: '#111113' }],
    priceNgn: 42000,
    rating: 4.7,
    reviewCount: 64,
    inStock: true,
    stockCount: 8,
    description: 'Heavyweight organic cotton-linen blend.',
    fitNote: 'Relaxed cut.',
    featuredRank: 2,
  },
  {
    id: 'p3',
    name: 'Precision Countertop Espresso',
    brand: 'Aura Precision',
    department: 'Home',
    category: 'Kitchen Tech',
    sizeType: 'one-size',
    sizes: ['One Size'],
    colors: [{ name: 'Matte Black', hex: '#18181B' }],
    priceNgn: 215000,
    rating: 4.95,
    reviewCount: 41,
    inStock: false,
    stockCount: 0,
    description: 'Compact PID espresso brewer.',
    fitNote: 'Standard 220V Nigerian plug.',
    featuredRank: 3,
  },
];

test('formatNaira renders clean Naira currency strings', () => {
  assert.equal(formatNaira(48500), '₦48,500');
  assert.equal(formatNaira(0), '₦0');
  assert.equal(formatNaira(1250000), '₦1,250,000');
});

test('calculateBagTotals applies free delivery at ₦75,000 threshold and Hub Pickup', () => {
  const underThreshold = calculateBagTotals(
    [
      {
        id: 'p2__L__Obsidian',
        productId: 'p2',
        name: 'Obsidian Linen Overshirt',
        brand: 'Kora Atelier',
        department: 'Men',
        size: 'L',
        color: 'Obsidian',
        unitPriceNgn: 42000,
        quantity: 1,
      },
    ],
    'Express Delivery'
  );
  assert.equal(underThreshold.subtotalNgn, 42000);
  assert.equal(underThreshold.deliveryFeeNgn, EXPRESS_DELIVERY_FEE_NGN);
  assert.equal(underThreshold.totalNgn, 42000 + EXPRESS_DELIVERY_FEE_NGN);
  assert.equal(
    underThreshold.remainingForFreeDeliveryNgn,
    FREE_DELIVERY_THRESHOLD_NGN - 42000
  );

  const overThreshold = calculateBagTotals(
    [
      {
        id: 'p2__L__Obsidian',
        productId: 'p2',
        name: 'Obsidian Linen Overshirt',
        brand: 'Kora Atelier',
        department: 'Men',
        size: 'L',
        color: 'Obsidian',
        unitPriceNgn: 42000,
        quantity: 2,
      },
    ],
    'Express Delivery'
  );
  assert.equal(overThreshold.subtotalNgn, 84000);
  assert.equal(overThreshold.deliveryFeeNgn, 0);
  assert.equal(overThreshold.qualifiesForFreeDelivery, true);

  const hubPickup = calculateBagTotals(
    [
      {
        id: 'p2__L__Obsidian',
        productId: 'p2',
        name: 'Obsidian Linen Overshirt',
        brand: 'Kora Atelier',
        department: 'Men',
        size: 'L',
        color: 'Obsidian',
        unitPriceNgn: 42000,
        quantity: 1,
      },
    ],
    'Hub Pickup'
  );
  assert.equal(hubPickup.deliveryFeeNgn, 0);
});

test('filterAndSortProducts handles search, department, size, and price sorting', () => {
  const bySearch = filterAndSortProducts(sampleProducts, {
    searchQuery: 'overshirt',
    department: 'All',
    brand: 'All',
    priceBracket: 'all',
    inStockOnly: false,
    sizeFilter: 'All',
    sortBy: 'featured',
  });
  assert.equal(bySearch.length, 1);
  assert.equal(bySearch[0].id, 'p2');

  const bySizeIncludesOneSize = filterAndSortProducts(sampleProducts, {
    searchQuery: '',
    department: 'All',
    brand: 'All',
    priceBracket: 'all',
    inStockOnly: true,
    sizeFilter: 'EU 42',
    sortBy: 'featured',
  });
  assert.equal(bySizeIncludesOneSize.length, 1);
  assert.equal(bySizeIncludesOneSize[0].id, 'p1');

  const sortedLowToHigh = filterAndSortProducts(sampleProducts, {
    searchQuery: '',
    department: 'All',
    brand: 'All',
    priceBracket: 'all',
    inStockOnly: false,
    sizeFilter: 'All',
    sortBy: 'price-asc',
  });
  assert.deepEqual(
    sortedLowToHigh.map((p) => p.id),
    ['p2', 'p1', 'p3']
  );
});

test('Fit Finder calculates apparel and footwear sizes accurately', () => {
  const mediumRegular = calculateApparelFit({
    heightCm: 175,
    weightKg: 70,
    fitPreference: 'Regular',
  });
  assert.equal(mediumRegular.size, 'M');

  const relaxedStepsUp = calculateApparelFit({
    heightCm: 175,
    weightKg: 70,
    fitPreference: 'Relaxed',
  });
  assert.equal(relaxedStepsUp.size, 'L');

  const shoeFit = calculateShoeFit({
    footLengthCm: 27.4,
    fitPreference: 'Regular',
  });
  assert.equal(shoeFit.size, 'EU 43');
});

test('validateShippingAddress enforces required fields and order number format', () => {
  const invalid = validateShippingAddress({
    fullName: 'A',
    phone: '123',
    street: 'No',
    city: '',
    state: 'Lagos',
  });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.fullName);
  assert.ok(invalid.errors.phone);
  assert.ok(invalid.errors.street);
  assert.ok(invalid.errors.city);

  const valid = validateShippingAddress({
    fullName: 'Tunde Adeyemi',
    phone: '+234 803 555 0192',
    street: '14 Admiralty Way, Lekki Phase 1',
    city: 'Lagos',
    state: 'Lagos',
  });
  assert.equal(valid.valid, true);
  assert.match(generateOrderNumber(), ORDER_NUMBER_PATTERN);
});
