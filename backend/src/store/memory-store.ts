export interface MemoryStoreOptions {
  // fire after set(); skipped for importSnapshot so we don't fsync 50 times on boot
  onMutate?: () => void;
}

// glorified Map — no db. One instance hung off fastify for carts/orders/discounts.
export class MemoryStore {
  private readonly backing = new Map<string, unknown>();
  private readonly onMutate: (() => void) | undefined;

  constructor(options?: MemoryStoreOptions) {
    this.onMutate = options?.onMutate;
  }

  private setInternal(key: string, value: unknown): void {
    this.backing.set(key, value);
  }

  get(key: string): unknown {
    return this.backing.get(key);
  }

  set(key: string, value: unknown): void {
    this.setInternal(key, value);
    this.onMutate?.();
  }

  has(key: string): boolean {
    return this.backing.has(key);
  }

  delete(key: string): boolean {
    return this.backing.delete(key);
  }

  clear(): void {
    this.backing.clear();
  }

  size(): number {
    return this.backing.size;
  }

  exportSnapshot(): Record<string, unknown> {
    return Object.fromEntries(this.backing);
  }

  importSnapshot(snapshot: Record<string, unknown>): void {
    this.backing.clear();
    for (const [k, v] of Object.entries(snapshot)) {
      this.setInternal(k, v);
    }
  }
}

export function createMemoryStore(options?: MemoryStoreOptions): MemoryStore {
  return new MemoryStore(options);
}
