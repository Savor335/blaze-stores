import test from 'node:test';
import assert from 'node:assert/strict';
import { ADMIN_EMAILS, isUserAdmin } from '../lib/firebase';
import { CATALOG_PRODUCTS } from '../data/catalog';
import { Product } from '../types/store';

test('isUserAdmin correctly validates solomonstg2008@gmail.com with case insensitivity', () => {
  assert.equal(isUserAdmin('solomonstg2008@gmail.com'), true);
  assert.equal(isUserAdmin('SolomonSTG2008@gmail.com'), true);
  assert.equal(isUserAdmin(' SOLOMONSTG2008@GMAIL.COM '), true);

  // Unauthorized emails
  assert.equal(isUserAdmin('otheruser@gmail.com'), false);
  assert.equal(isUserAdmin('admin@blazestore.ng'), false);
  assert.equal(isUserAdmin(null), false);
  assert.equal(isUserAdmin(undefined), false);
  assert.equal(isUserAdmin(''), false);
});

test('ADMIN_EMAILS array includes solomonstg2008@gmail.com as primary authorized administrator', () => {
  assert.ok(ADMIN_EMAILS.includes('solomonstg2008@gmail.com'));
});

test('Dynamic Firestore products merge seamlessly with baseline catalog', () => {
  const dynamicProduct: Product = {
    id: 'prod_test_123',
    name: 'Atelier Cashmere Overcoat',
    brand: 'Blaze Atelier',
    department: 'Men',
    category: 'Outerwear',
    sizeType: 'apparel',
    sizes: ['S', 'M', 'L', 'XL'],
    colors: [{ name: 'Onyx Black', hex: '#111113' }],
    priceNgn: 120000,
    rating: 5.0,
    reviewCount: 1,
    inStock: true,
    stockCount: 10,
    description: 'Ultra fine cashmere blend tailored coat.',
    fitNote: 'True to size with relaxed drape.',
    featuredRank: 999999,
  };

  const map = new Map<string, Product>();
  for (const p of CATALOG_PRODUCTS) {
    map.set(p.id, p);
  }
  map.set(dynamicProduct.id, dynamicProduct);

  const merged = Array.from(map.values()).sort(
    (a, b) => (b.featuredRank ?? 0) - (a.featuredRank ?? 0)
  );

  assert.equal(merged.length, CATALOG_PRODUCTS.length + 1);
  assert.equal(merged[0].id, 'prod_test_123'); // highest featured rank should appear first
  assert.equal(merged[0].name, 'Atelier Cashmere Overcoat');
});
