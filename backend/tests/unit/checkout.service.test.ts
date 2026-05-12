import { describe, expect, it } from 'vitest';

import { CATALOG_PRODUCTS, catalogById } from '../../src/modules/catalog/catalog.js';
import { BASE_DISCOUNT_CODES } from '../../src/modules/orders/discounts.js';
import { computeCheckout, roundMoneyCents } from '../../src/modules/orders/checkout.service.js';

describe('computeCheckout', () => {
  const catalog = catalogById();
  const noneUsed = new Set<string>();

  it('computes line totals and subtotal', () => {
    const result = computeCheckout(
      [{ productId: 'sku-mug', quantity: 2 }],
      catalog,
      undefined,
      BASE_DISCOUNT_CODES,
      noneUsed,
    );

    expect(result.ok).toBe(true);
    if (!result.ok) {
      return;
    }

    expect(result.value.lines).toHaveLength(1);
    expect(result.value.lines[0]?.lineTotalCents).toBe(2499 * 2);
    expect(result.value.subtotalCents).toBe(2499 * 2);
    expect(result.value.discountCents).toBe(0);
    expect(result.value.totalCents).toBe(2499 * 2);
  });

  it('applies a valid percentage discount', () => {
    const result = computeCheckout(
      [{ productId: CATALOG_PRODUCTS[0]!.id, quantity: 1 }],
      catalog,
      'WELCOME10',
      BASE_DISCOUNT_CODES,
      noneUsed,
    );

    expect(result.ok).toBe(true);
    if (!result.ok) {
      return;
    }

    expect(result.value.discountPercent).toBe(10);
    expect(result.value.discountCodeApplied).toBe('WELCOME10');
    expect(result.value.totalCents).toBe(result.value.subtotalCents - result.value.discountCents);
  });

  it('rejects unknown discount codes', () => {
    const result = computeCheckout(
      [{ productId: CATALOG_PRODUCTS[0]!.id, quantity: 1 }],
      catalog,
      'NOTREAL',
      BASE_DISCOUNT_CODES,
      noneUsed,
    );

    expect(result.ok).toBe(false);
    if (result.ok) {
      return;
    }

    expect(result.error).toMatchObject({ code: 'DISCOUNT_INVALID' });
  });

  it('rejects a code that was already redeemed (single-use)', () => {
    const used = new Set<string>(['WELCOME10']);
    const result = computeCheckout(
      [{ productId: CATALOG_PRODUCTS[0]!.id, quantity: 1 }],
      catalog,
      'WELCOME10',
      BASE_DISCOUNT_CODES,
      used,
    );

    expect(result.ok).toBe(false);
    if (result.ok) {
      return;
    }
    expect(result.error).toMatchObject({ code: 'DISCOUNT_ALREADY_USED', discountCode: 'WELCOME10' });
  });

  it('treats empty line items as empty cart', () => {
    const result = computeCheckout([], catalog, undefined, BASE_DISCOUNT_CODES, noneUsed);
    expect(result.ok).toBe(false);
    if (result.ok) {
      return;
    }
    expect(result.error.code).toBe('EMPTY_CART');
  });
});

describe('roundMoneyCents', () => {
  it('rounds .5 up (Math.round)', () => {
    expect(roundMoneyCents(10.4)).toBe(10);
    expect(roundMoneyCents(10.5)).toBe(11);
  });
});
