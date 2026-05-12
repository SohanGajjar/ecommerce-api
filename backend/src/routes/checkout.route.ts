import { randomUUID } from 'node:crypto';

import type { FastifyInstance } from 'fastify';

import { AppError } from '../lib/errors.js';
import { catalogById } from '../modules/catalog/catalog.js';
import {
  type CheckoutError,
  computeCheckout,
} from '../modules/orders/checkout.service.js';

import { ACTIVE_DISCOUNT_CODES } from '../modules/orders/discounts.js';

interface StoredOrder {
  orderId: string;
  createdAtIso: string;
  subtotalCents: number;
  discountCents: number;
  totalCents: number;
  discountCodeApplied: string | null;
}

const ORDERS_STORE_KEY = 'orders:v1';

function mapCheckoutError(error: CheckoutError): AppError {
  switch (error.code) {
    case 'EMPTY_CART':
      return new AppError('Cart cannot be empty', 'EMPTY_CART', 400);
    case 'INVALID_QUANTITY':
      return new AppError('Quantity must be a positive integer', 'INVALID_QUANTITY', 400, {
        productId: error.productId,
      });
    case 'UNKNOWN_PRODUCT':
      return new AppError('Unknown product', 'UNKNOWN_PRODUCT', 400, { productId: error.productId });
    case 'DISCOUNT_INVALID':
      return new AppError('Discount code is not valid', 'DISCOUNT_INVALID', 400, {
        discountCode: error.discountCode,
      });
    default: {
      throw new AppError('Unexpected checkout error', 'INTERNAL_ERROR', 500);
    }
  }
}

export async function registerCheckoutRoutes(instance: FastifyInstance): Promise<void> {
  instance.post('/checkout', {
    schema: {
      body: {
        type: 'object',
        required: ['items'],
        properties: {
          items: {
            type: 'array',
            minItems: 1,
            items: {
              type: 'object',
              required: ['productId', 'quantity'],
              additionalProperties: false,
              properties: {
                productId: { type: 'string', minLength: 1 },
                quantity: { type: 'integer', minimum: 1 },
              },
            },
          },
          discountCode: { type: 'string' },
        },
        additionalProperties: false,
      },
      response: {
        200: {
          type: 'object',
          required: [
            'orderId',
            'lines',
            'subtotalCents',
            'discountPercent',
            'discountCents',
            'totalCents',
            'discountCodeApplied',
          ],
          properties: {
            orderId: { type: 'string' },
            lines: { type: 'array' },
            subtotalCents: { type: 'number' },
            discountPercent: { type: 'number' },
            discountCents: { type: 'number' },
            totalCents: { type: 'number' },
            discountCodeApplied: { type: ['string', 'null'] },
          },
        },
      },
    },
    handler: async (request) => {
      const body = request.body as {
        items: { productId: string; quantity: number }[];
        discountCode?: string | null;
      };

      const result = computeCheckout(
        body.items,
        catalogById(),
        body.discountCode,
        ACTIVE_DISCOUNT_CODES,
      );

      if (!result.ok) {
        throw mapCheckoutError(result.error);
      }

      const orderId = randomUUID();
      const stored: StoredOrder = {
        orderId,
        createdAtIso: new Date().toISOString(),
        subtotalCents: result.value.subtotalCents,
        discountCents: result.value.discountCents,
        totalCents: result.value.totalCents,
        discountCodeApplied: result.value.discountCodeApplied,
      };

      const existing = (instance.store.get(ORDERS_STORE_KEY) as StoredOrder[] | undefined) ?? [];
      instance.store.set(ORDERS_STORE_KEY, [...existing, stored]);

      return {
        orderId,
        lines: result.value.lines,
        subtotalCents: result.value.subtotalCents,
        discountPercent: result.value.discountPercent,
        discountCents: result.value.discountCents,
        totalCents: result.value.totalCents,
        discountCodeApplied: result.value.discountCodeApplied,
      };
    },
  });
}
