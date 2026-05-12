import { afterEach, describe, expect, it } from 'vitest';

import { buildApp } from './app.js';
import { getEnv, resetEnvCache } from './config/env.js';

describe('buildApp', () => {
  afterEach(() => {
    resetEnvCache();
  });

  it('exposes health route', async () => {
    const app = await buildApp({
      env: getEnv({
        NODE_ENV: 'test',
        HOST: '127.0.0.1',
        PORT: '3100',
        LOG_LEVEL: 'silent',
      }),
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
});
