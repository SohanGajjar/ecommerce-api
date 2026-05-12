import { useMemo } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';

import type { CheckoutResponse } from '../api/types.js';
import { readCachedCheckoutReceipt } from '../lib/checkout-receipt-cache.js';
import { formatMoney } from '../lib/money.js';

export function OrderConfirmationPage() {
  const params = useParams();
  const location = useLocation();
  const state = location.state as { order?: CheckoutResponse } | undefined;

  const receipt = useMemo((): CheckoutResponse | undefined => {
    const orderId = params.orderId;
    if (!orderId) {
      return undefined;
    }
    const fromState = state?.order;
    if (fromState?.orderId === orderId) {
      return fromState;
    }
    return readCachedCheckoutReceipt(orderId);
  }, [params.orderId, state?.order]);

  if (!receipt) {
    return (
      <section className="stack">
        <div className="panel">
          <h1>Order</h1>
          <p className="text-error">
            Can&apos;t find that receipt in this tab (refresh nukes it, or you opened the URL cold).
            Id: <code>{params.orderId}</code>
          </p>
          <Link className="text-link" to="/shop">
            Return to shop
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className="stack">
      <div className="panel">
        <h1>Thanks for your order</h1>
        <p className="lede">
          Order <code>{receipt.orderId}</code>. Data&apos;s only in RAM on the server — restart clears it.
        </p>

        {receipt.rewardCoupon ? (
          <p className="panel__reward">
            <strong>Milestone reward:</strong> use code <code>{receipt.rewardCoupon.code}</code> for{' '}
            {receipt.rewardCoupon.percentOff}% off a future order.
          </p>
        ) : null}

        <dl className="kv">
          <div>
            <dt>Subtotal</dt>
            <dd>{formatMoney(receipt.subtotalCents)}</dd>
          </div>
          <div>
            <dt>Discount</dt>
            <dd>
              {receipt.discountCents > 0
                ? `${formatMoney(receipt.discountCents)} (${receipt.discountPercent}%)`
                : '—'}
            </dd>
          </div>
          <div>
            <dt>Total</dt>
            <dd>
              <strong>{formatMoney(receipt.totalCents)}</strong>
            </dd>
          </div>
          <div>
            <dt>Code applied</dt>
            <dd>{receipt.discountCodeApplied ?? '—'}</dd>
          </div>
        </dl>

        <div className="panel__section">
          <h2>Lines</h2>
          <ul className="mini-list">
            {receipt.lines.map((line) => (
              <li key={`${line.productId}-${line.quantity}`}>
                {line.name} × {line.quantity} — {formatMoney(line.lineTotalCents)}
              </li>
            ))}
          </ul>
        </div>

        <Link className="button" to="/shop">
          Keep shopping
        </Link>
      </div>
    </section>
  );
}
