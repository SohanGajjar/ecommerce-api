import type { FastifyInstance } from 'fastify';
import fp from 'fastify-plugin';
import { createMemoryStore } from '../infrastructure/memory-store.js';
import type { MemoryStore } from '../infrastructure/memory-store.js';

declare module 'fastify' {
  interface FastifyInstance {
    store: MemoryStore;
  }
}

/**
 * Attaches the process-wide memory store for upcoming domain modules.
 */
export const memoryStorePlugin = fp(async (app: FastifyInstance) => {
  const store = createMemoryStore();
  app.decorate('store', store);
});
