import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';

import { ApiError, getProducts, postCheckout } from '../api/client.js';
import type { CheckoutResponse } from '../api/types.js';
import { useCart } from '../context/cart-context.js';
import { rememberCheckoutReceipt } from '../lib/checkout-receipt-cache.js';
import { formatMoney } from '../lib/money.js';

export function CheckoutPage() {
  const cart = useCart();
  const navigate = useNavigate();
  const products = useQuery({ queryKey: ['products'], queryFn: getProducts });

  const [discountCode, setDiscountCode] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [milestoneOrder, setMilestoneOrder] = useState<CheckoutResponse | null>(null);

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
      rememberCheckoutReceipt(order);
      cart.clear();
      if (order.rewardCoupon) {
        const { code, percentOff } = order.rewardCoupon;
        console.log(
          `[nth-order] orderId=${order.orderId} code=${code} percentOff=${String(percentOff)}`,
        );
        setMilestoneOrder(order);
        return;
      }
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

  const submitDisabled = cart.lines.length === 0 || checkout.isPending;

  if (milestoneOrder && milestoneOrder.rewardCoupon) {
    const order = milestoneOrder;
    const reward = milestoneOrder.rewardCoupon;
    return (
      <section className="stack">
        <header className="page-header">
          <h1>Milestone reward</h1>
          <p className="lede">Nice — you hit a milestone order.</p>
        </header>
        <div className="panel stack">
          <p className="panel__reward">
            <strong>Your code:</strong> <code>{reward.code}</code> — {reward.percentOff}% off your next order
            (single use).
          </p>
          <p className="muted small">It&apos;s on the receipt too. No email, sorry — copy if you need it.</p>
          <div className="form-actions">
            <button
              type="button"
              className="button"
              onClick={() => {
                navigate(`/orders/${order.orderId}`, { state: { order } });
                setMilestoneOrder(null);
              }}
            >
              View receipt
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="stack">
      <header className="page-header">
        <h1>Checkout</h1>
        <p className="lede">Totals get recomputed on the server; the subtotal here is just a preview.</p>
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
              <p className="muted small">Optional. Bad codes come back as errors from the API.</p>
            </div>
          </div>

          {formError ? <p className="text-error">Error: {formError}</p> : null}

          <div className="form-actions">
            <Link className="button button--ghost" to="/cart">
              Back to cart
            </Link>
            <button type="submit" className="button" disabled={submitDisabled}>
              {checkout.isPending ? 'Placing order…' : 'Place order'}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
