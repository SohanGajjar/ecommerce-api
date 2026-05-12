import { createContext, useContext } from 'react';

import type { CartLine, CatalogProduct } from '../api/types.js';

export interface CartContextValue {
  lines: CartLine[];
  add: (productId: string, quantity: number) => void;
  setQuantity: (productId: string, quantity: number) => void;
  remove: (productId: string) => void;
  clear: () => void;
  totalQuantity: number;
  lineCount: number;
  subtotalCents: (catalog: CatalogProduct[]) => number;
}

export const CartContext = createContext<CartContextValue | undefined>(undefined);

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used within CartProvider');
  }
  return ctx;
}
