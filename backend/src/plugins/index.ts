import sensible from '@fastify/sensible';
import type { FastifyInstance } from 'fastify';
import fp from 'fastify-plugin';

import type { AppEnv } from '../config/env.js';
import { corsPlugin } from './cors.plugin.js';
import { memoryStorePlugin } from './memory-store.plugin.js';

export interface PluginsOptions {
  env: AppEnv;
}

/**
 * Registers cross-cutting Fastify plugins in a stable order.
 */
export const registerPlugins = fp(
  async (app: FastifyInstance, opts: PluginsOptions) => {
    await app.register(sensible);
    await app.register(corsPlugin, { env: opts.env });
    await app.register(memoryStorePlugin);
  },
  { name: 'register-plugins' },
);
