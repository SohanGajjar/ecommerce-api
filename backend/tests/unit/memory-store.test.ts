import { describe, expect, it, vi } from 'vitest';

import { createMemoryStore } from '../../src/store/memory-store.js';

describe('MemoryStore', () => {
  it('round-trips exportSnapshot / importSnapshot', () => {
    const a = createMemoryStore();
    a.set('orders:v1', [{ orderId: 'x' }]);
    a.set('k', 1);

    const b = createMemoryStore();
    b.importSnapshot(a.exportSnapshot());

    expect(b.get('k')).toBe(1);
    expect(b.get('orders:v1')).toEqual([{ orderId: 'x' }]);
  });

  it('does not invoke onMutate during importSnapshot', () => {
    const onMutate = vi.fn();
    const store = createMemoryStore({ onMutate });
    store.importSnapshot({ a: 1 });
    expect(onMutate).not.toHaveBeenCalled();
    store.set('b', 2);
    expect(onMutate).toHaveBeenCalledTimes(1);
  });
});
