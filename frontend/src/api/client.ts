import type { CheckoutRequest, CheckoutResponse, HealthResponse, ProductsResponse } from './types.js';

// blank base = browser talks to Vite, which proxies /v1. Set VITE_API_BASE_URL when UI is hosted separately.
const API_BASE = import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, '') ?? '';

export function apiUrl(path: string): string {
  if (!path.startsWith('/')) {
    throw new Error(`API paths must be absolute, got: ${path}`);
  }

  return `${API_BASE}${path}`;
}

export interface ParsedApiFailure {
  status: number;
  code?: string;
  message?: string;
  rawBody: string;
}

export class ApiError extends Error {
  public override readonly name = 'ApiError';
  public readonly failure: ParsedApiFailure;

  constructor(failure: ParsedApiFailure) {
    super(failure.message ?? `Request failed (${failure.status})`);
    this.failure = failure;
  }
}

function parseFailure(status: number, rawBody: string): ParsedApiFailure {
  try {
    const value = JSON.parse(rawBody) as Record<string, unknown>;

    if (typeof value.code === 'string') {
      return {
        status,
        code: value.code,
        message: typeof value.message === 'string' ? value.message : undefined,
        rawBody,
      };
    }

    const nested = value.error as Record<string, unknown> | undefined;
    if (nested && typeof nested.code === 'string') {
      return {
        status,
        code: nested.code,
        message: typeof nested.message === 'string' ? nested.message : undefined,
        rawBody,
      };
    }
  } catch {
    // not json
  }

  return { status, rawBody };
}

export async function apiJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(apiUrl(path), {
    ...init,
    headers: {
      Accept: 'application/json',
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...(init?.headers ?? {}),
    },
  });

  const rawBody = await response.text();

  if (!response.ok) {
    throw new ApiError(parseFailure(response.status, rawBody));
  }

  return JSON.parse(rawBody) as T;
}

export function getHealth(): Promise<HealthResponse> {
  return apiJson<HealthResponse>('/v1/health');
}

export function getProducts(): Promise<ProductsResponse> {
  return apiJson<ProductsResponse>('/v1/products');
}

export function postCheckout(body: CheckoutRequest): Promise<CheckoutResponse> {
  return apiJson<CheckoutResponse>('/v1/checkout', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}
