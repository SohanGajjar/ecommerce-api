import { randomUUID } from 'node:crypto';

import type { FastifyInstance } from 'fastify';

import type { AppEnv } from '../config/env.js';
import { AppError } from '../lib/errors.js';
import { catalogById } from '../modules/catalog/catalog.js';
import {
  type CheckoutError,
  type LineItemInput,
  computeCheckout,
} from '../modules/orders/checkout.service.js';
import { getRedeemedDiscountCodes, recordDiscountRedemption } from '../modules/orders/discount-redemptions.js';
import { mergeWithDynamicCodes } from '../modules/orders/discounts.js';
import { getDynamicDiscountMap, resolveNthOrderCoupon } from '../modules/orders/nth-order-coupon.js';
import { appendOrder, type PersistedOrder } from '../modules/orders/order-repository.js';
import {
  cartStateToLineItems,
  clearServerCart,
  loadCart,
} from '../services/cart.service.js';

function toAppError(error: CheckoutError): AppError {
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
    case 'DISCOUNT_ALREADY_USED':
      return new AppError('Discount code has already been used', 'DISCOUNT_ALREADY_USED', 400, {
        discountCode: error.discountCode,
      });
    default:
      return new AppError('Unexpected checkout error', 'INTERNAL_ERROR', 500);
  }
}

// body is either { cartId } or { items } — not both. SPA uses items.
export async function registerCheckoutRoutes(instance: FastifyInstance, env: AppEnv): Promise<void> {
  instance.post('/checkout', {
    schema: {
      body: {
        type: 'object',
        additionalProperties: false,
        properties: {
          cartId: { type: 'string', minLength: 1 },
          discountCode: { type: 'string' },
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
        },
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
            'rewardCoupon',
          ],
          properties: {
            orderId: { type: 'string' },
            lines: { type: 'array' },
            subtotalCents: { type: 'number' },
            discountPercent: { type: 'number' },
            discountCents: { type: 'number' },
            totalCents: { type: 'number' },
            discountCodeApplied: { type: ['string', 'null'] },
            rewardCoupon: {
              anyOf: [
                { type: 'null' },
                {
                  type: 'object',
                  additionalProperties: false,
                  required: ['code', 'percentOff'],
                  properties: {
                    code: { type: 'string' },
                    percentOff: { type: 'integer' },
                  },
                },
              ],
            },
          },
        },
      },
    },
    handler: async (request) => {
      const body = request.body as {
        cartId?: string;
        items?: LineItemInput[];
        discountCode?: string | null;
      };

      const hasCartId = typeof body.cartId === 'string' && body.cartId.trim().length > 0;
      const hasItems = Array.isArray(body.items) && body.items.length > 0;

      if (hasCartId === hasItems) {
        throw new AppError(
          'Provide exactly one of cartId (server cart) or items (inline lines)',
          'INVALID_CHECKOUT_BODY',
          400,
        );
      }

      let lineItems: LineItemInput[];
      let cartIdUsed: string | null = null;

      if (hasCartId) {
        const rawCartId = body.cartId;
        if (typeof rawCartId !== 'string') {
          throw new AppError('Invalid cartId', 'INVALID_CHECKOUT_BODY', 400);
        }
        cartIdUsed = rawCartId.trim();
        const state = loadCart(instance.store, cartIdUsed);
        lineItems = cartStateToLineItems(state);
      } else {
        const inlineItems = body.items;
        if (!inlineItems) {
          throw new AppError('Missing items', 'INVALID_CHECKOUT_BODY', 400);
        }
        lineItems = inlineItems;
      }

      const dynamicCodes = getDynamicDiscountMap(instance.store);
      const allCodes = mergeWithDynamicCodes(dynamicCodes);
      const redeemed = getRedeemedDiscountCodes(instance.store);

      const result = computeCheckout(
        lineItems,
        catalogById(),
        body.discountCode,
        allCodes,
        redeemed,
      );

      if (!result.ok) {
        throw toAppError(result.error);
      }

      const orderId = randomUUID();
      const itemsPurchased = lineItems.reduce((sum, row) => sum + row.quantity, 0);

      const stored: PersistedOrder = {
        orderId,
        createdAtIso: new Date().toISOString(),
        subtotalCents: result.value.subtotalCents,
        discountCents: result.value.discountCents,
        totalCents: result.value.totalCents,
        discountCodeApplied: result.value.discountCodeApplied,
        itemsPurchased,
      };

      const orders = appendOrder(instance.store, stored);

      if (result.value.discountCodeApplied) {
        recordDiscountRedemption(instance.store, result.value.discountCodeApplied);
      }

      if (cartIdUsed) {
        clearServerCart(instance.store, cartIdUsed);
      }

      const nth = resolveNthOrderCoupon(instance.store, env, orders.length);
      const rewardCoupon =
        nth.type === 'issued' || nth.type === 'already_issued' ? nth.coupon : null;

      if (rewardCoupon) {
        console.log(
          `[nth-order] completedOrderCount=${String(orders.length)} code=${rewardCoupon.code} percentOff=${String(rewardCoupon.percentOff)}`,
        );
      }

      return {
        orderId,
        lines: result.value.lines,
        subtotalCents: result.value.subtotalCents,
        discountPercent: result.value.discountPercent,
        discountCents: result.value.discountCents,
        totalCents: result.value.totalCents,
        discountCodeApplied: result.value.discountCodeApplied,
        rewardCoupon,
      };
    },
  });
}
