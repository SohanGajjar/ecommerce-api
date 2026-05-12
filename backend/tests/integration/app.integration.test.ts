import { afterEach, describe, expect, it } from 'vitest';

import { buildApp } from '../../src/app.js';
import { getEnv, resetEnvCache } from '../../src/config/env.js';

function testEnv(overrides: Record<string, string> = {}): ReturnType<typeof getEnv> {
  return getEnv({
    NODE_ENV: 'test',
    HOST: '127.0.0.1',
    PORT: '3100',
    LOG_LEVEL: 'silent',
    CORS_ORIGINS: 'http://localhost:5173',
    DISCOUNT_EVERY_N_ORDERS: '5',
    DISCOUNT_NTH_PERCENT_OFF: '20',
    ADMIN_API_TOKEN: '',
    ...overrides,
  });
}

describe('HTTP API (integration)', () => {
  afterEach(() => {
    resetEnvCache();
  });

  it('exposes health route', async () => {
    const app = await buildApp({
      env: testEnv(),
      disableRequestId: true,
    });

    const response = await app.inject({ method: 'GET', url: '/v1/health' });
    expect(response.statusCode).toBe(200);

    const body = JSON.parse(response.body) as {
      status: string;
      uptimeSeconds: number;
      env: string;
      storeKeys: number;
    };

    expect(body.status).toBe('ok');
    expect(body.env).toBe('test');
    expect(typeof body.uptimeSeconds).toBe('number');
    expect(body.storeKeys).toBe(0);

    await app.close();
  });

  it('lists catalog products', async () => {
    const app = await buildApp({ env: testEnv(), disableRequestId: true });

    const response = await app.inject({ method: 'GET', url: '/v1/products' });
    expect(response.statusCode).toBe(200);

    const body = JSON.parse(response.body) as { products: { id: string }[] };
    expect(body.products.length).toBeGreaterThan(0);

    await app.close();
  });

  it('POST /cart/add creates a cart and merges lines', async () => {
    const app = await buildApp({ env: testEnv(), disableRequestId: true });

    const add = await app.inject({
      method: 'POST',
      url: '/v1/cart/add',
      payload: { productId: 'sku-mug', quantity: 1 },
    });
    expect(add.statusCode).toBe(200);
    const cart = JSON.parse(add.body) as { cartId: string; lines: { productId: string; quantity: number }[] };
    expect(cart.lines).toEqual([{ productId: 'sku-mug', quantity: 1 }]);

    const add2 = await app.inject({
      method: 'POST',
      url: '/v1/cart/add',
      payload: { productId: 'sku-mug', quantity: 2, cartId: cart.cartId },
    });
    expect(add2.statusCode).toBe(200);
    expect(JSON.parse(add2.body).lines).toEqual([{ productId: 'sku-mug', quantity: 3 }]);

    await app.close();
  });

  it('checkouts a server cart by cartId', async () => {
    const app = await buildApp({ env: testEnv(), disableRequestId: true });

    const { cartId } = JSON.parse(
      (
        await app.inject({
          method: 'POST',
          url: '/v1/cart/add',
          payload: { productId: 'sku-notebook', quantity: 2 },
        })
      ).body,
    ) as { cartId: string };

    const co = await app.inject({
      method: 'POST',
      url: '/v1/checkout',
      payload: { cartId },
    });
    expect(co.statusCode).toBe(200);
    expect(JSON.parse(co.body).lines.length).toBeGreaterThan(0);

    const empty = await app.inject({
      method: 'POST',
      url: '/v1/checkout',
      payload: { cartId },
    });
    expect(empty.statusCode).toBe(400);
    const emptyErr = JSON.parse(empty.body) as { error?: { code?: string }; code?: string };
    expect(emptyErr.error?.code ?? emptyErr.code).toBe('EMPTY_CART');

    await app.close();
  });

  it('rejects checkout when both cartId and items are sent', async () => {
    const app = await buildApp({ env: testEnv(), disableRequestId: true });
    const res = await app.inject({
      method: 'POST',
      url: '/v1/checkout',
      payload: {
        cartId: 'nope',
        items: [{ productId: 'sku-mug', quantity: 1 }],
      },
    });
    expect(res.statusCode).toBe(400);
    const err = JSON.parse(res.body) as { error?: { code?: string }; code?: string };
    expect(err.error?.code ?? err.code).toBe('INVALID_CHECKOUT_BODY');
    await app.close();
  });

  it('places checkout with a valid discount code', async () => {
    const app = await buildApp({ env: testEnv(), disableRequestId: true });

    const response = await app.inject({
      method: 'POST',
      url: '/v1/checkout',
      payload: {
        items: [{ productId: 'sku-mug', quantity: 1 }],
        discountCode: 'WELCOME10',
      },
    });

    expect(response.statusCode).toBe(200);
    const body = JSON.parse(response.body) as {
      orderId: string;
      discountCodeApplied: string | null;
      discountCents: number;
    };

    expect(body.orderId.length).toBeGreaterThan(0);
    expect(body.discountCodeApplied).toBe('WELCOME10');
    expect(body.discountCents).toBeGreaterThan(0);

    await app.close();
  });

  it('rejects reusing the same discount code (single-use)', async () => {
    const app = await buildApp({ env: testEnv(), disableRequestId: true });
    const payload = {
      items: [{ productId: 'sku-mug', quantity: 1 }],
      discountCode: 'VIP15',
    };

    const ok = await app.inject({ method: 'POST', url: '/v1/checkout', payload });
    expect(ok.statusCode).toBe(200);

    const bad = await app.inject({ method: 'POST', url: '/v1/checkout', payload });
    expect(bad.statusCode).toBe(400);
    const err = JSON.parse(bad.body) as { error?: { code?: string }; code?: string };
    expect(err.error?.code ?? err.code).toBe('DISCOUNT_ALREADY_USED');

    await app.close();
  });

  it('rejects invalid discount codes', async () => {
    const app = await buildApp({ env: testEnv(), disableRequestId: true });

    const response = await app.inject({
      method: 'POST',
      url: '/v1/checkout',
      payload: {
        items: [{ productId: 'sku-mug', quantity: 1 }],
        discountCode: 'NOT-A-CODE',
      },
    });

    expect(response.statusCode).toBe(400);
    const payload = JSON.parse(response.body) as {
      error?: { code?: string };
      code?: string;
    };

    const code = payload.error?.code ?? payload.code;
    expect(code).toBe('DISCOUNT_INVALID');

    await app.close();
  });

  it('mints rewardCoupon on the 5th checkout when DISCOUNT_EVERY_N_ORDERS is 5', async () => {
    const app = await buildApp({
      env: testEnv({ DISCOUNT_EVERY_N_ORDERS: '5', DISCOUNT_NTH_PERCENT_OFF: '20' }),
      disableRequestId: true,
    });
    const line = { items: [{ productId: 'sku-mug', quantity: 1 }] };

    for (let i = 1; i < 5; i++) {
      const res = await app.inject({ method: 'POST', url: '/v1/checkout', payload: line });
      expect(res.statusCode).toBe(200);
      expect(JSON.parse(res.body).rewardCoupon).toBeNull();
    }

    const fifth = await app.inject({ method: 'POST', url: '/v1/checkout', payload: line });
    expect(fifth.statusCode).toBe(200);
    const body = JSON.parse(fifth.body) as { rewardCoupon: { code: string; percentOff: number } | null };
    expect(body.rewardCoupon).not.toBeNull();
    expect(body.rewardCoupon?.code.startsWith('NTH-')).toBe(true);
    expect(body.rewardCoupon?.percentOff).toBe(20);

    await app.close();
  });

  it('mints a reward coupon on every Nth completed order', async () => {
    const app = await buildApp({
      env: testEnv({ DISCOUNT_EVERY_N_ORDERS: '2', DISCOUNT_NTH_PERCENT_OFF: '25' }),
      disableRequestId: true,
    });

    const payload = { items: [{ productId: 'sku-mug', quantity: 1 }] };

    const first = await app.inject({ method: 'POST', url: '/v1/checkout', payload });
    expect(first.statusCode).toBe(200);
    expect(JSON.parse(first.body).rewardCoupon).toBeNull();

    const second = await app.inject({ method: 'POST', url: '/v1/checkout', payload });
    expect(second.statusCode).toBe(200);
    const body = JSON.parse(second.body) as {
      rewardCoupon: { code: string; percentOff: number } | null;
    };
    expect(body.rewardCoupon).not.toBeNull();
    expect(body.rewardCoupon?.percentOff).toBe(25);
    expect(body.rewardCoupon?.code.startsWith('NTH-')).toBe(true);

    const third = await app.inject({ method: 'POST', url: '/v1/checkout', payload });
    expect(JSON.parse(third.body).rewardCoupon).toBeNull();

    await app.close();
  });

  it('admin stats rolls up orders', async () => {
    const app = await buildApp({ env: testEnv(), disableRequestId: true });

    await app.inject({
      method: 'POST',
      url: '/v1/checkout',
      payload: { items: [{ productId: 'sku-mug', quantity: 2 }], discountCode: 'WELCOME10' },
    });

    const res = await app.inject({ method: 'GET', url: '/v1/admin/stats' });
    expect(res.statusCode).toBe(200);
    const stats = JSON.parse(res.body) as {
      orderCount: number;
      itemsPurchased: number;
      revenueCents: number;
      totalDiscountsCents: number;
      discountCodes: { kind: string }[];
    };

    expect(stats.orderCount).toBe(1);
    expect(stats.itemsPurchased).toBe(2);
    expect(stats.revenueCents).toBeGreaterThan(0);
    expect(stats.totalDiscountsCents).toBeGreaterThan(0);
    expect(stats.discountCodes.some((c) => c.kind === 'static')).toBe(true);

    await app.close();
  });

  it('admin routes require bearer token when ADMIN_API_TOKEN is set', async () => {
    const app = await buildApp({
      env: testEnv({ ADMIN_API_TOKEN: 'test-admin-secret' }),
      disableRequestId: true,
    });

    const denied = await app.inject({ method: 'GET', url: '/v1/admin/stats' });
    expect(denied.statusCode).toBe(401);

    const ok = await app.inject({
      method: 'GET',
      url: '/v1/admin/stats',
      headers: { authorization: 'Bearer test-admin-secret' },
    });
    expect(ok.statusCode).toBe(200);

    await app.close();
  });

  it('POST /admin/generate-discount returns 400 when order count is not on a milestone', async () => {
    const app = await buildApp({
      env: testEnv({ DISCOUNT_EVERY_N_ORDERS: '5' }),
      disableRequestId: true,
    });

    await app.inject({
      method: 'POST',
      url: '/v1/checkout',
      payload: { items: [{ productId: 'sku-mug', quantity: 1 }] },
    });

    const gen = await app.inject({ method: 'POST', url: '/v1/admin/generate-discount' });
    expect(gen.statusCode).toBe(400);
    const errBody = JSON.parse(gen.body) as { error?: { code?: string }; code?: string };
    const errCode = errBody.error?.code ?? errBody.code;
    expect(errCode).toBe('COUPON_NOT_ELIGIBLE');

    await app.close();
  });

  it('legacy POST /admin/discounts/generate still works', async () => {
    const app = await buildApp({
      env: testEnv({ DISCOUNT_EVERY_N_ORDERS: '5' }),
      disableRequestId: true,
    });

    await app.inject({
      method: 'POST',
      url: '/v1/checkout',
      payload: { items: [{ productId: 'sku-mug', quantity: 1 }] },
    });

    const gen = await app.inject({ method: 'POST', url: '/v1/admin/discounts/generate' });
    expect(gen.statusCode).toBe(400);

    await app.close();
  });

  it('admin generate-discount returns the existing nth coupon after checkout minted it', async () => {
    const app = await buildApp({
      env: testEnv({ DISCOUNT_EVERY_N_ORDERS: '2', DISCOUNT_NTH_PERCENT_OFF: '18' }),
      disableRequestId: true,
    });
    const line = { items: [{ productId: 'sku-mug', quantity: 1 }] };
    await app.inject({ method: 'POST', url: '/v1/checkout', payload: line });
    await app.inject({ method: 'POST', url: '/v1/checkout', payload: line });

    const gen = await app.inject({ method: 'POST', url: '/v1/admin/generate-discount' });
    expect(gen.statusCode).toBe(200);
    const body = JSON.parse(gen.body) as { alreadyIssued: boolean; code: string; percentOff: number };
    expect(body.alreadyIssued).toBe(true);
    expect(body.percentOff).toBe(18);
    expect(body.code.startsWith('NTH-')).toBe(true);

    await app.close();
  });
});
