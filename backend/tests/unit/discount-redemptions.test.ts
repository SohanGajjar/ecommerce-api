import { describe, expect, it } from 'vitest';

import { createMemoryStore } from '../../src/store/memory-store.js';
import {
  getRedeemedDiscountCodes,
  recordDiscountRedemption,
} from '../../src/modules/orders/discount-redemptions.js';

describe('discount redemptions', () => {
  it('tracks redeemed codes in the store', () => {
    const store = createMemoryStore();
    expect(getRedeemedDiscountCodes(store).has('VIP15')).toBe(false);
    recordDiscountRedemption(store, 'VIP15');
    expect(getRedeemedDiscountCodes(store).has('VIP15')).toBe(true);
  });

  it('dedupes the same code on repeated recordings', () => {
    const store = createMemoryStore();
    recordDiscountRedemption(store, 'WELCOME10');
    recordDiscountRedemption(store, 'WELCOME10');
    expect(getRedeemedDiscountCodes(store).size).toBe(1);
  });
});
