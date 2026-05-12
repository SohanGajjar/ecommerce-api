// hard-coded promos; NTH-* codes from nth-order-coupon land in the same map at checkout
export const BASE_DISCOUNT_CODES = new Map<string, number>([
  ['WELCOME10', 10],
  ['VIP15', 15],
]);

export function mergeWithDynamicCodes(dynamic: ReadonlyMap<string, number>): Map<string, number> {
  const out = new Map(BASE_DISCOUNT_CODES);
  for (const [code, pct] of dynamic) {
    out.set(code, pct);
  }
  return out;
}
