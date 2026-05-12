import type { FastifyInstance } from 'fastify';

import type { AppEnv } from '../config/env.js';

// home page pings this; storeKeys is just a sanity check that the plugin ran
export async function registerHealthRoutes(instance: FastifyInstance, env: AppEnv): Promise<void> {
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
    handler: async (): Promise<{
      status: string;
      uptimeSeconds: number;
      env: string;
      storeKeys: number;
    }> => {
      return {
        status: 'ok',
        uptimeSeconds: Math.round(process.uptime()),
        env: env.NODE_ENV,
        storeKeys: instance.store.size(),
      };
    },
  });
}
