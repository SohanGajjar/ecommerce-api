import { describe, expect, it } from 'vitest';

import { CATALOG_PRODUCTS, catalogById } from '../catalog/catalog.js';
import { ACTIVE_DISCOUNT_CODES } from './discounts.js';
import { computeCheckout, roundMoneyCents } from './checkout.service.js';

describe('computeCheckout', () => {
  const catalog = catalogById();

  it('computes line totals and subtotal', () => {
    const result = computeCheckout(
      [{ productId: 'sku-mug', quantity: 2 }],
      catalog,
      undefined,
      ACTIVE_DISCOUNT_CODES,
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
      ACTIVE_DISCOUNT_CODES,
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
      ACTIVE_DISCOUNT_CODES,
    );

    expect(result.ok).toBe(false);
    if (result.ok) {
      return;
    }

    expect(result.error).toMatchObject({ code: 'DISCOUNT_INVALID' });
  });
});

describe('roundMoneyCents', () => {
  it('rounds halves up', () => {
    expect(roundMoneyCents(10.4)).toBe(10);
    expect(roundMoneyCents(10.5)).toBe(11);
  });
});
