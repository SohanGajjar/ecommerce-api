import { describe, expect, it } from 'vitest';

import { err, ok, unwrapOr } from './result.js';

describe('Result helpers', () => {
  it('unwraps ok values', () => {
    expect(unwrapOr(ok(1), 0)).toBe(1);
  });

  it('falls back on err', () => {
    expect(unwrapOr(err('nope'), 0)).toBe(0);
  });
});
