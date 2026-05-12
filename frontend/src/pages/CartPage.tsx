import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';

import { getProducts } from '../api/client.js';
import { useCart } from '../context/cart-context.js';
import { formatMoney } from '../lib/money.js';

export function CartPage() {
  const cart = useCart();
  const products = useQuery({ queryKey: ['products'], queryFn: getProducts });

  const catalog = useMemo(() => products.data?.products ?? [], [products.data]);

  const rows = useMemo(() => {
    const byId = new Map(catalog.map((p) => [p.id, p]));
    return cart.lines
      .map((line) => {
        const product = byId.get(line.productId);
        if (!product) {
          return null;
        }
        return { line, product };
      })
      .filter((row): row is NonNullable<typeof row> => row !== null);
  }, [cart.lines, catalog]);

  const subtotal = cart.subtotalCents(catalog);

  return (
    <section className="stack">
      <header className="page-header">
        <h1>Your cart</h1>
        <p className="lede">Stash here until you&apos;re ready — nothing hits the server yet.</p>
      </header>

      {cart.lines.length === 0 ? (
        <div className="panel">
          <p>Your cart is empty.</p>
          <Link className="text-link" to="/shop">
            Continue shopping
          </Link>
        </div>
      ) : null}

      {cart.lines.length > 0 ? (
        <div className="panel">
          <table className="table">
            <thead>
              <tr>
                <th>Item</th>
                <th>Qty</th>
                <th>Line total</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {rows.map(({ line, product }) => (
                <tr key={line.productId}>
                  <td>
                    <div className="table-title">{product.name}</div>
                    <div className="muted">{formatMoney(product.priceCents)} each</div>
                  </td>
                  <td>
                    <input
                      className="qty"
                      type="number"
                      min={1}
                      value={line.quantity}
                      onChange={(event) => {
                        const next = Number.parseInt(event.target.value, 10);
                        if (Number.isNaN(next)) {
                          return;
                        }
                        cart.setQuantity(line.productId, next);
                      }}
                    />
                  </td>
                  <td>{formatMoney(product.priceCents * line.quantity)}</td>
                  <td className="table-actions">
                    <button type="button" className="link-button" onClick={() => cart.remove(line.productId)}>
                      Remove
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="cart-summary">
            <div>
              <span className="muted">Subtotal</span>
              <strong>{formatMoney(subtotal)}</strong>
            </div>
            <div className="cart-summary__actions">
              <button type="button" className="button button--ghost" onClick={() => cart.clear()}>
                Clear cart
              </button>
              <Link className="button" to="/checkout">
                Continue to checkout
              </Link>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
