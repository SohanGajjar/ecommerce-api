import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';

import { ApiError, getProducts, postCheckout } from '../api/client.js';
import type { CheckoutResponse } from '../api/types.js';
import { useCart } from '../context/cart-context.js';
import { formatMoney } from '../lib/money.js';

export function CheckoutPage() {
  const cart = useCart();
  const navigate = useNavigate();
  const products = useQuery({ queryKey: ['products'], queryFn: getProducts });

  const [discountCode, setDiscountCode] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const catalog = products.data?.products ?? [];
  const subtotal = cart.subtotalCents(catalog);

  const checkout = useMutation({
    mutationFn: async () => {
      setFormError(null);
      return postCheckout({
        items: cart.lines,
        ...(discountCode.trim().length > 0 ? { discountCode: discountCode.trim() } : {}),
      });
    },
    onSuccess: (order: CheckoutResponse) => {
      cart.clear();
      navigate(`/orders/${order.orderId}`, { state: { order } });
    },
    onError: (error: unknown) => {
      if (error instanceof ApiError) {
        setFormError(error.failure.code ?? error.message);
        return;
      }

      setFormError('Unexpected error');
    },
  });

  const disabled = useMemo(() => cart.lines.length === 0 || checkout.isPending, [cart.lines.length, checkout.isPending]);

  return (
    <section className="stack">
      <header className="page-header">
        <h1>Checkout</h1>
        <p className="lede">
          Totals are computed server-side so discount validation stays authoritative.
        </p>
      </header>

      {cart.lines.length === 0 ? (
        <div className="panel">
          <p>Your cart is empty.</p>
          <Link className="text-link" to="/shop">
            Browse products
          </Link>
        </div>
      ) : (
        <form
          className="panel stack"
          onSubmit={(event) => {
            event.preventDefault();
            checkout.mutate();
          }}
        >
          <div className="split">
            <div>
              <h2>Order summary</h2>
              <p className="muted">Subtotal (client preview): {formatMoney(subtotal)}</p>
              <ul className="mini-list">
                {cart.lines.map((line) => (
                  <li key={line.productId}>
                    {line.productId} × {line.quantity}
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <label className="field">
                <span>Discount code</span>
                <input
                  value={discountCode}
                  onChange={(event) => setDiscountCode(event.target.value)}
                  placeholder="Try WELCOME10"
                  autoComplete="off"
                />
              </label>
              <p className="muted small">
                Leave blank for no discount. Invalid codes are rejected by the API.
              </p>
            </div>
          </div>

          {formError ? <p className="text-error">Error: {formError}</p> : null}

          <div className="form-actions">
            <Link className="button button--ghost" to="/cart">
              Back to cart
            </Link>
            <button type="submit" className="button" disabled={disabled}>
              {checkout.isPending ? 'Placing order…' : 'Place order'}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
