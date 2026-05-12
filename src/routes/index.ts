import type { FastifyInstance } from 'fastify';

import type { AppEnv } from '../config/env.js';

export async function registerRoutes(app: FastifyInstance, env: AppEnv): Promise<void> {
  await app.register(
    async (instance) => {
      instance.get('/health', {
        schema: {
          response: {
            200: {
              type: 'object',
              required: ['status', 'uptimeSeconds', 'env'],
              properties: {
                status: { type: 'string' },
                uptimeSeconds: { type: 'number' },
                env: { type: 'string' },
                storeKeys: { type: 'number' },
              },
            },
          },
        },
        handler: async () => {
          return {
            status: 'ok',
            uptimeSeconds: Math.round(process.uptime()),
            env: env.NODE_ENV,
            storeKeys: instance.store.size(),
          };
        },
      });
    },
    { prefix: '/v1' },
  );
}
