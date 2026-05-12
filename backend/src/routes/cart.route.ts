import type { FastifyInstance } from 'fastify';

import { AppError } from '../lib/errors.js';
import { catalogById } from '../modules/catalog/catalog.js';
import {
  addItemToServerCart,
  formatCartLines,
  resolveCartId,
} from '../services/cart.service.js';

// POST /cart/add — merge qty by productId
export async function registerCartRoutes(instance: FastifyInstance): Promise<void> {
  instance.post('/cart/add', {
    schema: {
      body: {
        type: 'object',
        required: ['productId', 'quantity'],
        additionalProperties: false,
        properties: {
          productId: { type: 'string', minLength: 1 },
          quantity: { type: 'integer', minimum: 1 },
          cartId: { type: 'string', minLength: 1 },
        },
      },
      response: {
        200: {
          type: 'object',
          required: ['cartId', 'lines'],
          properties: {
            cartId: { type: 'string' },
            lines: {
              type: 'array',
              items: {
                type: 'object',
                required: ['productId', 'quantity'],
                additionalProperties: false,
                properties: {
                  productId: { type: 'string' },
                  quantity: { type: 'integer' },
                },
              },
            },
          },
        },
      },
    },
    handler: async (request) => {
      const body = request.body as {
        productId: string;
        quantity: number;
        cartId?: string;
      };

      const catalog = catalogById();
      if (!catalog.has(body.productId)) {
        throw new AppError('Unknown product', 'UNKNOWN_PRODUCT', 400, { productId: body.productId });
      }

      const cartId = resolveCartId(body.cartId);
      const state = addItemToServerCart(instance.store, cartId, body.productId, body.quantity);

      return {
        cartId,
        lines: formatCartLines(state),
      };
    },
  });
}
