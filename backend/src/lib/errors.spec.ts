import { describe, expect, it } from 'vitest';

import { AppError, isAppError, isOperationalError } from './errors.js';

describe('AppError', () => {
  it('serializes to JSON without throwing', () => {
    const error = new AppError('Not found', 'NOT_FOUND', 404, { id: 'abc' });
    expect(error.toJSON()).toMatchObject({
      code: 'NOT_FOUND',
      message: 'Not found',
      details: { id: 'abc' },
    });
  });
});

describe('type guards', () => {
  it('identifies AppError instances', () => {
    expect(isAppError(new AppError('x', 'X', 400))).toBe(true);
    expect(isAppError(new Error('x'))).toBe(false);
  });

  it('treats AppError as operational', () => {
    expect(isOperationalError(new AppError('x', 'X', 400))).toBe(true);
    expect(isOperationalError(new Error('x'))).toBe(false);
  });
});
