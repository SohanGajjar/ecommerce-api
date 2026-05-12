/**
 * Typed key-value store for in-process state. Later chunks can compose domain
 * repositories on top of dedicated namespaces without introducing a database yet.
 */
export class MemoryStore {
  private readonly backing = new Map<string, unknown>();

  get(key: string): unknown {
    return this.backing.get(key);
  }

  set(key: string, value: unknown): void {
    this.backing.set(key, value);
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

  /** Intended for tests and admin diagnostics; avoid exposing raw keys in public APIs. */
  size(): number {
    return this.backing.size;
  }
}

export function createMemoryStore(): MemoryStore {
  return new MemoryStore();
}
