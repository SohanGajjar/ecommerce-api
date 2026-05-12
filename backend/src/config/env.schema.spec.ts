import { describe, expect, it } from 'vitest';

import { parseRawEnv } from './env.schema.js';

describe('parseRawEnv', () => {
  it('applies defaults when optional variables are missing', () => {
    const env = parseRawEnv({});
    expect(env.NODE_ENV).toBe('development');
    expect(env.HOST).toBe('0.0.0.0');
    expect(env.PORT).toBe(3000);
    expect(env.LOG_LEVEL).toBe('info');
    expect(env.CORS_ORIGINS).toBe('http://localhost:5173');
    expect(env.DISCOUNT_EVERY_N_ORDERS).toBe(5);
    expect(env.DISCOUNT_NTH_PERCENT_OFF).toBe(20);
    expect(env.ADMIN_API_TOKEN).toBe('');
  });

  it('coerces PORT from strings', () => {
    const env = parseRawEnv({ PORT: '8080' });
    expect(env.PORT).toBe(8080);
  });

  it('rejects invalid NODE_ENV', () => {
    expect(() => parseRawEnv({ NODE_ENV: 'staging' })).toThrow();
  });
});
