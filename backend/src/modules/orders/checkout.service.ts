import type { CatalogProduct } from '../catalog/catalog.js';
import { err, ok, type Result } from '../../lib/result.js';

export interface LineItemInput {
  productId: string;
  quantity: number;
}

export interface CheckoutLine {
  productId: string;
  name: string;
  quantity: number;
  unitPriceCents: number;
  lineTotalCents: number;
}

export interface CheckoutComputation {
  lines: CheckoutLine[];
  subtotalCents: number;
  discountPercent: number;
  discountCents: number;
  totalCents: number;
  discountCodeApplied: string | null;
}

export type CheckoutError =
  | { code: 'EMPTY_CART' }
  | { code: 'UNKNOWN_PRODUCT'; productId: string }
  | { code: 'INVALID_QUANTITY'; productId: string }
  | { code: 'DISCOUNT_INVALID'; discountCode: string }
  | { code: 'DISCOUNT_ALREADY_USED'; discountCode: string };

export function roundMoneyCents(value: number): number {
  return Math.round(value);
}

// single optional % code; check redeemed set first so used codes read as "already used" not "invalid"
export function computeCheckout(
  items: LineItemInput[],
  catalog: Map<string, CatalogProduct>,
  discountCode: string | null | undefined,
  validDiscounts: ReadonlyMap<string, number>,
  redeemedDiscountCodes: ReadonlySet<string>,
): Result<CheckoutComputation, CheckoutError> {
  if (items.length === 0) {
    return err({ code: 'EMPTY_CART' });
  }

  const lines: CheckoutLine[] = [];

  for (const item of items) {
    if (!Number.isInteger(item.quantity) || item.quantity <= 0) {
      return err({ code: 'INVALID_QUANTITY', productId: item.productId });
    }

    const product = catalog.get(item.productId);
    if (!product) {
      return err({ code: 'UNKNOWN_PRODUCT', productId: item.productId });
    }

    lines.push({
      productId: product.id,
      name: product.name,
      quantity: item.quantity,
      unitPriceCents: product.priceCents,
      lineTotalCents: product.priceCents * item.quantity,
    });
  }

  const subtotalCents = lines.reduce((sum, line) => sum + line.lineTotalCents, 0);

  const normalizedCode =
    typeof discountCode === 'string' && discountCode.trim().length > 0
      ? discountCode.trim()
      : null;

  let discountPercent = 0;
  let discountCodeApplied: string | null = null;

  if (normalizedCode) {
    if (redeemedDiscountCodes.has(normalizedCode)) {
      return err({ code: 'DISCOUNT_ALREADY_USED', discountCode: normalizedCode });
    }

    const percent = validDiscounts.get(normalizedCode);
    if (percent === undefined) {
      return err({ code: 'DISCOUNT_INVALID', discountCode: normalizedCode });
    }

    discountPercent = percent;
    discountCodeApplied = normalizedCode;
  }

  const discountCents = roundMoneyCents((subtotalCents * discountPercent) / 100);
  const totalCents = Math.max(subtotalCents - discountCents, 0);

  return ok({
    lines,
    subtotalCents,
    discountPercent,
    discountCents,
    totalCents,
    discountCodeApplied,
  });
}
