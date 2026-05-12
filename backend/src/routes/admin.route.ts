import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';

import type { AppEnv } from '../config/env.js';
import { AppError } from '../lib/errors.js';
import { resolveNthOrderCoupon } from '../modules/orders/nth-order-coupon.js';
import { loadOrders } from '../modules/orders/order-repository.js';
import { buildAdminStats } from '../services/stats.service.js';

function requireAdmin(env: AppEnv) {
  return async function adminGate(request: FastifyRequest, _reply: FastifyReply): Promise<void> {
    const token = env.ADMIN_API_TOKEN;
    if (!token) {
      return; // local dev: leave admin open
    }
    const auth = request.headers.authorization;
    if (auth !== `Bearer ${token}`) {
      throw new AppError('Unauthorized', 'UNAUTHORIZED', 401);
    }
  };
}

const adminStatsResponseSchema = {
  200: {
    type: 'object',
    required: ['orderCount', 'itemsPurchased', 'revenueCents', 'totalDiscountsCents', 'discountCodes'],
    properties: {
      orderCount: { type: 'integer' },
      itemsPurchased: { type: 'integer' },
      revenueCents: { type: 'integer' },
      totalDiscountsCents: { type: 'integer' },
      discountCodes: {
        type: 'array',
        items: {
          type: 'object',
          required: ['code', 'percentOff', 'kind'],
          additionalProperties: true,
          properties: {
            code: { type: 'string' },
            percentOff: { type: 'integer' },
            kind: { type: 'string', enum: ['static', 'nth-order'] },
            issuedAtOrderNumber: { type: 'integer' },
          },
        },
      },
    },
  },
} as const;

const generateDiscountResponseSchema = {
  200: {
    type: 'object',
    required: ['code', 'percentOff', 'alreadyIssued'],
    properties: {
      code: { type: 'string' },
      percentOff: { type: 'integer' },
      alreadyIssued: { type: 'boolean' },
    },
  },
} as const;

// stats + generate-discount (duplicate route kept for an old curl habit)
export async function registerAdminRoutes(instance: FastifyInstance, env: AppEnv): Promise<void> {
  const gate = requireAdmin(env);

  instance.get(
    '/admin/stats',
    {
      preHandler: gate,
      schema: {
        response: adminStatsResponseSchema,
      },
    },
    async () => buildAdminStats(instance.store),
  );

  const runGenerateDiscount = async () => {
    const orders = loadOrders(instance.store);
    const count = orders.length;
    const outcome = resolveNthOrderCoupon(instance.store, env, count);

    if (outcome.type === 'not_eligible') {
      throw new AppError(
        `Not eligible yet — completed orders must be a multiple of ${String(env.DISCOUNT_EVERY_N_ORDERS)} (have ${String(count)}).`,
        'COUPON_NOT_ELIGIBLE',
        400,
      );
    }

    if (outcome.type === 'already_issued') {
      return {
        code: outcome.coupon.code,
        percentOff: outcome.coupon.percentOff,
        alreadyIssued: true,
      };
    }

    return {
      code: outcome.coupon.code,
      percentOff: outcome.coupon.percentOff,
      alreadyIssued: false,
    };
  };

  instance.post(
    '/admin/generate-discount',
    {
      preHandler: gate,
      schema: {
        response: generateDiscountResponseSchema,
      },
    },
    runGenerateDiscount,
  );

  instance.post(
    '/admin/discounts/generate',
    {
      preHandler: gate,
      schema: {
        response: generateDiscountResponseSchema,
      },
    },
    runGenerateDiscount,
  );
}
