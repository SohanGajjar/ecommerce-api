import type { CheckoutResponse } from '../api/types.js';

const key = (orderId: string) => `ridge-checkout-receipt:${orderId}`;

// router state evaporates on refresh; this keeps the receipt in-tab
export function rememberCheckoutReceipt(order: CheckoutResponse): void {
  try {
    sessionStorage.setItem(key(order.orderId), JSON.stringify(order));
  } catch {
    // quota / private mode — whatever
  }
}

export function readCachedCheckoutReceipt(orderId: string): CheckoutResponse | undefined {
  try {
    const raw = sessionStorage.getItem(key(orderId));
    if (!raw) {
      return undefined;
    }
    const value = JSON.parse(raw) as CheckoutResponse;
    return value.orderId === orderId ? value : undefined;
  } catch {
    return undefined;
  }
}
