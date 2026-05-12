import { describe, expect, it } from 'vitest';

import { createMemoryStore } from '../../src/store/memory-store.js';
import { resolveNthOrderCoupon } from '../../src/modules/orders/nth-order-coupon.js';

const env = { DISCOUNT_EVERY_N_ORDERS: 3, DISCOUNT_NTH_PERCENT_OFF: 12 };

describe('nth-order coupon eligibility', () => {
  it('skips when order count is not a multiple of N', () => {
    const store = createMemoryStore();
    expect(resolveNthOrderCoupon(store, env, 1).type).toBe('not_eligible');
    expect(resolveNthOrderCoupon(store, env, 2).type).toBe('not_eligible');
  });

  it('issues on the Nth order and stays idempotent for the same milestone', () => {
    const store = createMemoryStore();
    const first = resolveNthOrderCoupon(store, env, 3);
    expect(first.type).toBe('issued');
    if (first.type !== 'issued') {
      return;
    }
    expect(first.coupon.code.startsWith('NTH-')).toBe(true);
    expect(first.coupon.percentOff).toBe(12);

    const second = resolveNthOrderCoupon(store, env, 3);
    expect(second.type).toBe('already_issued');
    if (second.type !== 'already_issued') {
      return;
    }
    expect(second.coupon.code).toBe(first.coupon.code);
  });

  it('can issue again on the next milestone (2N, 3N, …)', () => {
    const store = createMemoryStore();
    resolveNthOrderCoupon(store, env, 3);
    const next = resolveNthOrderCoupon(store, env, 6);
    expect(next.type).toBe('issued');
    if (next.type !== 'issued') {
      return;
    }
    expect(next.coupon.code).not.toBe('');
  });

  it('repairs orphan milestone markers (milestone without log) and still mints', () => {
    const store = createMemoryStore();
    store.set('discount:nth-milestone-counts:v1', [3]);
    const out = resolveNthOrderCoupon(store, env, 3);
    expect(out.type).toBe('issued');
    if (out.type !== 'issued') {
      return;
    }
    expect(out.coupon.code.startsWith('NTH-')).toBe(true);
  });
});
