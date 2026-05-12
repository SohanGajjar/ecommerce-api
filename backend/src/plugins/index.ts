import sensible from '@fastify/sensible';
import type { FastifyInstance } from 'fastify';
import fp from 'fastify-plugin';

import type { AppEnv } from '../config/env.js';
import { corsPlugin } from './cors.plugin.js';
import { memoryStorePlugin } from './memory-store.plugin.js';

export interface PluginsOptions {
  env: AppEnv;
}

// order matters: sensible → cors → store on app
export const registerPlugins = fp(
  async (app: FastifyInstance, opts: PluginsOptions) => {
    await app.register(sensible);
    await app.register(corsPlugin, { env: opts.env });
    await app.register(memoryStorePlugin, { env: opts.env });
  },
  { name: 'register-plugins' },
);
