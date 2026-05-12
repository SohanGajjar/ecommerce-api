import type { MemoryStore } from '../../store/memory-store.js';

// one redemption per code globally (demo rule)
const REDEEMED_CODES_KEY = 'discount:redeemed-codes:v1';

export function getRedeemedDiscountCodes(store: MemoryStore): Set<string> {
  const raw = store.get(REDEEMED_CODES_KEY) as string[] | undefined;
  return new Set(raw ?? []);
}

export function recordDiscountRedemption(store: MemoryStore, code: string): void {
  const normalized = code.trim();
  if (!normalized) {
    return;
  }
  const list = [...getRedeemedDiscountCodes(store)];
  if (!list.includes(normalized)) {
    list.push(normalized);
  }
  store.set(REDEEMED_CODES_KEY, list);
}
