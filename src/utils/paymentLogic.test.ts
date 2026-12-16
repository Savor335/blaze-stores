import test from 'node:test';
import assert from 'node:assert/strict';
import { CATALOG_PRODUCTS } from '../data/catalog.ts';
import {
  computeAuthoritativeTotals,
  detectCardBrand,
  passesLuhnCheck,
  validateCardFields,
} from './paymentLogic.ts';

test('computeAuthoritativeTotals derives Naira totals strictly from server catalog', () => {
  const totals = computeAuthoritativeTotals(
    [{ productId: 'obsidian-linen-overshirt', quantity: 1 }],
    CATALOG_PRODUCTS,
    'Express Delivery'
  );
  assert.equal(totals.subtotalNgn, 48500);
  assert.equal(totals.deliveryFeeNgn, 4500);
  assert.equal(totals.totalNgn, 53000);
  assert.equal(totals.amountKobo, 5300000);

  assert.throws(() =>
    computeAuthoritativeTotals(
      [{ productId: 'non-existent-sku', quantity: 1 }],
      CATALOG_PRODUCTS,
      'Express Delivery'
    )
  );
});

test('detectCardBrand and passesLuhnCheck recognize Nigerian Verve, Visa, and Mastercard', () => {
  assert.equal(detectCardBrand('4111 1111 1111 1111'), 'Visa');
  assert.equal(detectCardBrand('5399 8311 1111 1111'), 'Mastercard');
  assert.equal(detectCardBrand('5061 0500 0000 0000'), 'Verve');
  assert.equal(passesLuhnCheck('4111111111111111'), true);
  assert.equal(passesLuhnCheck('4111111111111112'), false);
});

test('validateCardFields enforces Luhn, expiry, and CVV', () => {
  const valid = validateCardFields({
    cardNumber: '4111 1111 1111 1111',
    expiry: '12/29',
    cvv: '424',
  });
  assert.equal(valid.valid, true);
  assert.equal(valid.maskedCard, 'Visa •••• 1111');

  const expired = validateCardFields({
    cardNumber: '4111 1111 1111 1111',
    expiry: '01/20',
    cvv: '12',
  });
  assert.equal(expired.valid, false);
  assert.ok(expired.errors.expiry);
  assert.ok(expired.errors.cvv);
});
