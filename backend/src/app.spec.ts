import { afterEach, describe, expect, it } from 'vitest';

import { buildApp } from './app.js';
import { getEnv, resetEnvCache } from './config/env.js';

function testEnv(): ReturnType<typeof getEnv> {
  return getEnv({
    NODE_ENV: 'test',
    HOST: '127.0.0.1',
    PORT: '3100',
    LOG_LEVEL: 'silent',
    CORS_ORIGINS: 'http://localhost:5173',
  });
}

describe('buildApp', () => {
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
});
