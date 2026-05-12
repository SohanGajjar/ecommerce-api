import type { FastifyInstance } from 'fastify';

import type { AppEnv } from '../config/env.js';
import { registerAdminRoutes } from './admin.route.js';
import { registerCartRoutes } from './cart.route.js';
import { registerCheckoutRoutes } from './checkout.route.js';
import { registerHealthRoutes } from './health.route.js';
import { registerProductRoutes } from './products.route.js';

// everything customer-facing hangs off /v1
export async function registerRoutes(app: FastifyInstance, env: AppEnv): Promise<void> {
  await app.register(
    async (instance) => {
      await registerHealthRoutes(instance, env);
      await registerProductRoutes(instance);
      await registerCartRoutes(instance);
      await registerCheckoutRoutes(instance, env);
      await registerAdminRoutes(instance, env);
    },
    { prefix: '/v1' },
  );
}
