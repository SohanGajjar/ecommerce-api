import type { FastifyInstance } from 'fastify';

import type { AppEnv } from '../config/env.js';
import { registerCheckoutRoutes } from './checkout.route.js';
import { registerHealthRoutes } from './health.route.js';
import { registerProductRoutes } from './products.route.js';

export async function registerRoutes(app: FastifyInstance, env: AppEnv): Promise<void> {
  await app.register(
    async (instance) => {
      await registerHealthRoutes(instance, env);
      await registerProductRoutes(instance);
      await registerCheckoutRoutes(instance);
    },
    { prefix: '/v1' },
  );
}
