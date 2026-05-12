import { describe, expect, it } from 'vitest';

import { createMemoryStore } from '../../src/store/memory-store.js';
import {
  addItemToServerCart,
  cartStateToLineItems,
  clearServerCart,
  loadCart,
  resolveCartId,
} from '../../src/services/cart.service.js';

describe('cart.service', () => {
  it('merges quantities for the same productId', () => {
    const store = createMemoryStore();
    const id = 'cart-test-1';
    addItemToServerCart(store, id, 'sku-mug', 1);
    addItemToServerCart(store, id, 'sku-mug', 2);
    const lines = cartStateToLineItems(loadCart(store, id));
    expect(lines).toEqual([{ productId: 'sku-mug', quantity: 3 }]);
  });

  it('clears a cart bucket so checkout cannot reuse stale lines', () => {
    const store = createMemoryStore();
    const id = 'cart-test-2';
    addItemToServerCart(store, id, 'sku-tote', 1);
    clearServerCart(store, id);
    expect(cartStateToLineItems(loadCart(store, id))).toHaveLength(0);
  });

  it('resolveCartId mints a UUID when the client omits one', () => {
    const a = resolveCartId(undefined);
    const b = resolveCartId(undefined);
    expect(a.length).toBeGreaterThan(10);
    expect(a).not.toBe(b);
  });

  it('resolveCartId trims provided ids', () => {
    expect(resolveCartId('  my-cart  ')).toBe('my-cart');
  });
});
