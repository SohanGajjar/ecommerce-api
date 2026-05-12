import type { MemoryStore } from '../../store/memory-store.js';

export const ORDERS_STORE_KEY = 'orders:v1';

export interface PersistedOrder {
  orderId: string;
  createdAtIso: string;
  subtotalCents: number;
  discountCents: number;
  totalCents: number;
  discountCodeApplied: string | null;
  itemsPurchased: number;
}

export function loadOrders(store: MemoryStore): PersistedOrder[] {
  return (store.get(ORDERS_STORE_KEY) as PersistedOrder[] | undefined) ?? [];
}

export function saveOrders(store: MemoryStore, orders: PersistedOrder[]): void {
  store.set(ORDERS_STORE_KEY, orders);
}

export function appendOrder(store: MemoryStore, order: PersistedOrder): PersistedOrder[] {
  const next = [...loadOrders(store), order];
  saveOrders(store, next);
  return next;
}
