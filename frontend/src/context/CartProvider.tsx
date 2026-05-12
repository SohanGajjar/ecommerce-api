import { useCallback, useEffect, useMemo, useReducer, type ReactNode } from 'react';

import type { CartLine, CatalogProduct } from '../api/types.js';
import { CartContext } from './cart-context.js';

const STORAGE_KEY = 'ridge-cart-v1'; // survives refresh; cleared after successful checkout

type CartState = {
  linesByProductId: Record<string, CartLine>;
};

type CartAction =
  | { type: 'HYDRATE'; lines: CartLine[] }
  | { type: 'ADD'; productId: string; quantity: number }
  | { type: 'SET_QTY'; productId: string; quantity: number }
  | { type: 'REMOVE'; productId: string }
  | { type: 'CLEAR' };

function reducer(state: CartState, action: CartAction): CartState {
  switch (action.type) {
    case 'HYDRATE': {
      const next: CartState = { linesByProductId: {} };
      for (const line of action.lines) {
        next.linesByProductId[line.productId] = { ...line };
      }
      return next;
    }
    case 'ADD': {
      const existing = state.linesByProductId[action.productId];
      const nextQty = (existing?.quantity ?? 0) + action.quantity;
      return {
        linesByProductId: {
          ...state.linesByProductId,
          [action.productId]: { productId: action.productId, quantity: nextQty },
        },
      };
    }
    case 'SET_QTY': {
      if (action.quantity <= 0) {
        const next = { ...state.linesByProductId };
        delete next[action.productId];
        return { linesByProductId: next };
      }

      return {
        linesByProductId: {
          ...state.linesByProductId,
          [action.productId]: { productId: action.productId, quantity: action.quantity },
        },
      };
    }
    case 'REMOVE': {
      const next = { ...state.linesByProductId };
      delete next[action.productId];
      return { linesByProductId: next };
    }
    case 'CLEAR':
      return { linesByProductId: {} };
    default:
      return state;
  }
}

function readStorage(): CartLine[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return [];
    }

    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed
      .map((row) => row as Partial<CartLine>)
      .filter(
        (row): row is CartLine =>
          typeof row.productId === 'string' &&
          typeof row.quantity === 'number' &&
          Number.isInteger(row.quantity) &&
          row.quantity > 0,
      );
  } catch {
    return [];
  }
}

function writeStorage(lines: CartLine[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, { linesByProductId: {} });

  useEffect(() => {
    dispatch({ type: 'HYDRATE', lines: readStorage() });
  }, []);

  useEffect(() => {
    writeStorage(Object.values(state.linesByProductId));
  }, [state.linesByProductId]);

  const lines = useMemo(() => Object.values(state.linesByProductId), [state.linesByProductId]);

  const add = useCallback((productId: string, quantity: number) => {
    dispatch({ type: 'ADD', productId, quantity });
  }, []);

  const setQuantity = useCallback((productId: string, quantity: number) => {
    dispatch({ type: 'SET_QTY', productId, quantity });
  }, []);

  const remove = useCallback((productId: string) => {
    dispatch({ type: 'REMOVE', productId });
  }, []);

  const clear = useCallback(() => {
    dispatch({ type: 'CLEAR' });
  }, []);

  const totalQuantity = useMemo(
    () => lines.reduce((sum, line) => sum + line.quantity, 0),
    [lines],
  );

  const lineCount = lines.length;

  const subtotalCents = useCallback(
    (catalog: CatalogProduct[]) => {
      const byId = new Map(catalog.map((p) => [p.id, p]));
      return lines.reduce((sum, line) => {
        const product = byId.get(line.productId);
        if (!product) {
          return sum;
        }
        return sum + product.priceCents * line.quantity;
      }, 0);
    },
    [lines],
  );

  const value = useMemo(
    () => ({
      lines,
      add,
      setQuantity,
      remove,
      clear,
      totalQuantity,
      lineCount,
      subtotalCents,
    }),
    [add, clear, lineCount, lines, remove, setQuantity, subtotalCents, totalQuantity],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
