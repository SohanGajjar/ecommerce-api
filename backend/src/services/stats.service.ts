import type { MemoryStore } from '../store/memory-store.js';
import { BASE_DISCOUNT_CODES } from '../modules/orders/discounts.js';
import { readIssuedLog } from '../modules/orders/nth-order-coupon.js';
import { loadOrders } from '../modules/orders/order-repository.js';

export interface AdminDiscountCodeRow {
  code: string;
  percentOff: number;
  kind: 'static' | 'nth-order';
  issuedAtOrderNumber?: number;
}

export interface AdminStatsPayload {
  orderCount: number;
  itemsPurchased: number;
  revenueCents: number;
  totalDiscountsCents: number;
  discountCodes: AdminDiscountCodeRow[];
}

// pulled out of the route so tests don't need inject()
export function buildAdminStats(store: MemoryStore): AdminStatsPayload {
  const orders = loadOrders(store);
  const itemsPurchased = orders.reduce((sum, o) => sum + o.itemsPurchased, 0);
  const revenueCents = orders.reduce((sum, o) => sum + o.totalCents, 0);
  const totalDiscountsCents = orders.reduce((sum, o) => sum + o.discountCents, 0);
  const issued = readIssuedLog(store);

  const discountCodes: AdminDiscountCodeRow[] = [
    ...[...BASE_DISCOUNT_CODES.entries()].map(([code, percentOff]) => ({
      code,
      percentOff,
      kind: 'static' as const,
    })),
    ...issued.map((row) => ({
      code: row.code,
      percentOff: row.percentOff,
      kind: 'nth-order' as const,
      issuedAtOrderNumber: row.atOrderNumber,
    })),
  ];

  return {
    orderCount: orders.length,
    itemsPurchased,
    revenueCents,
    totalDiscountsCents,
    discountCodes,
  };
}
