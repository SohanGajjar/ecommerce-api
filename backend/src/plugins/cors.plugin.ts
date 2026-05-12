import cors from '@fastify/cors';
import type { FastifyInstance } from 'fastify';
import fp from 'fastify-plugin';

import type { AppEnv } from '../config/env.js';

export interface CorsPluginOptions {
  env: AppEnv;
}

/**
 * Browser clients (Vite dev server, deployed SPA origins) need explicit CORS allow-lists in production.
 */
async function corsPluginImpl(app: FastifyInstance, opts: CorsPluginOptions): Promise<void> {
  const origins = opts.env.CORS_ORIGINS.split(',')
    .map((s) => s.trim())
    .filter((s) => s.length > 0);

  let origin: boolean | string | string[];
  if (origins.length === 0) {
    origin = true;
  } else if (origins.length === 1) {
    origin = origins[0] ?? true;
  } else {
    origin = origins;
  }

  await app.register(cors, { origin });
}

export const corsPlugin = fp(corsPluginImpl, { name: 'cors' });
