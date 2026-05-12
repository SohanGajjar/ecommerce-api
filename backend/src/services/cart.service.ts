import { randomUUID } from 'node:crypto';

import type { MemoryStore } from '../store/memory-store.js';
import type { LineItemInput } from '../modules/orders/checkout.service.js';

const CART_KEY_PREFIX = 'cart:v1:';

export interface ServerCartState {
  lines: Record<string, number>;
}

function cartStorageKey(cartId: string): string {
  return `${CART_KEY_PREFIX}${cartId}`;
}

export function loadCart(store: MemoryStore, cartId: string): ServerCartState {
  return (store.get(cartStorageKey(cartId)) as ServerCartState | undefined) ?? { lines: {} };
}

export function addItemToServerCart(
  store: MemoryStore,
  cartId: string,
  productId: string,
  quantity: number,
): ServerCartState {
  if (!Number.isInteger(quantity) || quantity < 1) {
    throw new RangeError('quantity must be a positive integer');
  }

  const state = loadCart(store, cartId);
  const nextQty = (state.lines[productId] ?? 0) + quantity;
  state.lines[productId] = nextQty;
  store.set(cartStorageKey(cartId), state);
  return state;
}

export function resolveCartId(provided: string | undefined): string {
  if (typeof provided === 'string' && provided.trim().length > 0) {
    return provided.trim();
  }
  return randomUUID();
}

export function cartStateToLineItems(state: ServerCartState): LineItemInput[] {
  return Object.entries(state.lines).map(([productId, quantity]) => ({ productId, quantity }));
}

export function clearServerCart(store: MemoryStore, cartId: string): void {
  store.delete(cartStorageKey(cartId));
}

export function formatCartLines(state: ServerCartState): { productId: string; quantity: number }[] {
  return cartStateToLineItems(state);
}
