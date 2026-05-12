import { describe, expect, it } from 'vitest';

import { createMemoryStore } from '../../src/store/memory-store.js';
import { appendOrder } from '../../src/modules/orders/order-repository.js';
import { buildAdminStats } from '../../src/services/stats.service.js';

describe('buildAdminStats', () => {
  it('aggregates items, revenue, and discounts from persisted orders', () => {
    const store = createMemoryStore();
    appendOrder(store, {
      orderId: 'o1',
      createdAtIso: new Date().toISOString(),
      subtotalCents: 1000,
      discountCents: 100,
      totalCents: 900,
      discountCodeApplied: 'WELCOME10',
      itemsPurchased: 3,
    });
    appendOrder(store, {
      orderId: 'o2',
      createdAtIso: new Date().toISOString(),
      subtotalCents: 500,
      discountCents: 0,
      totalCents: 500,
      discountCodeApplied: null,
      itemsPurchased: 1,
    });

    const stats = buildAdminStats(store);
    expect(stats.orderCount).toBe(2);
    expect(stats.itemsPurchased).toBe(4);
    expect(stats.revenueCents).toBe(1400);
    expect(stats.totalDiscountsCents).toBe(100);
    expect(stats.discountCodes.some((c) => c.kind === 'static')).toBe(true);
  });

  it('returns zeros when no orders exist', () => {
    const store = createMemoryStore();
    const stats = buildAdminStats(store);
    expect(stats.orderCount).toBe(0);
    expect(stats.itemsPurchased).toBe(0);
    expect(stats.revenueCents).toBe(0);
    expect(stats.totalDiscountsCents).toBe(0);
  });
});
