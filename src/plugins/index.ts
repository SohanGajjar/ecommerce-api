import type { FastifyInstance } from 'fastify';
import sensible from '@fastify/sensible';
import fp from 'fastify-plugin';
import { memoryStorePlugin } from './memory-store.plugin.js';

/**
 * Registers cross-cutting Fastify plugins in a stable order.
 */
export const registerPlugins = fp(async (app: FastifyInstance) => {
  await app.register(sensible);
  await app.register(memoryStorePlugin);
});
