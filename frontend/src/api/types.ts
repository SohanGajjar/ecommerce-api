export interface HealthResponse {
  status: string;
  uptimeSeconds: number;
  env: string;
  storeKeys: number;
}

export interface CatalogProduct {
  id: string;
  name: string;
  description: string;
  priceCents: number;
}

export interface ProductsResponse {
  products: CatalogProduct[];
}

export interface CartLine {
  productId: string;
  quantity: number;
}

export interface CheckoutResponse {
  orderId: string;
  lines: {
    productId: string;
    name: string;
    quantity: number;
    unitPriceCents: number;
    lineTotalCents: number;
  }[];
  subtotalCents: number;
  discountPercent: number;
  discountCents: number;
  totalCents: number;
  discountCodeApplied: string | null;
  rewardCoupon: { code: string; percentOff: number } | null; // every Nth order, see env
}

export interface CheckoutRequest {
  items: CartLine[];
  discountCode?: string;
}
