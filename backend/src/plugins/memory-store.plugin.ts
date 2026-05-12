import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import type { FastifyInstance } from 'fastify';
import fp from 'fastify-plugin';

import type { AppEnv } from '../config/env.js';
import { createMemoryStore } from '../store/memory-store.js';
import type { MemoryStore } from '../store/memory-store.js';

declare module 'fastify' {
  interface FastifyInstance {
    store: MemoryStore;
  }
}

const backendRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

export interface MemoryStorePluginOptions {
  env: AppEnv;
}

async function loadStoreFromDisk(
  store: MemoryStore,
  filePath: string,
  log: FastifyInstance['log'],
): Promise<void> {
  try {
    const raw = await readFile(filePath, 'utf-8');
    const data = JSON.parse(raw) as Record<string, unknown>;
    store.importSnapshot(data);
  } catch (error: unknown) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code === 'ENOENT') {
      return;
    }
    log.warn({ err: error }, 'could not load store snapshot; starting with an empty store');
  }
}

async function saveStoreToDisk(store: MemoryStore, filePath: string): Promise<void> {
  const payload = `${JSON.stringify(store.exportSnapshot())}\n`;
  await writeFile(filePath, payload, 'utf-8');
}

// dev-only: dump store to backend/.ecommerce-memory.json so tsx watch doesn't wipe order counts
export const memoryStorePlugin = fp(
  async (app: FastifyInstance, opts: MemoryStorePluginOptions) => {
    const persistPath =
      opts.env.NODE_ENV === 'development' ? path.join(backendRoot, '.ecommerce-memory.json') : null;

    const debounce: { id: ReturnType<typeof setTimeout> | undefined } = { id: undefined };

    const store =
      persistPath === null
        ? createMemoryStore()
        : createMemoryStore({
            onMutate: () => {
              if (debounce.id !== undefined) {
                clearTimeout(debounce.id);
              }
              debounce.id = setTimeout(() => {
                debounce.id = undefined;
                void saveStoreToDisk(store, persistPath).catch((err: unknown) => {
                  app.log.error({ err }, 'failed to persist memory store');
                });
              }, 100);
            },
          });

    if (persistPath !== null) {
      await loadStoreFromDisk(store, persistPath, app.log);
    }

    app.decorate('store', store);

    if (persistPath !== null) {
      app.addHook('onClose', async () => {
        if (debounce.id !== undefined) {
          clearTimeout(debounce.id);
          debounce.id = undefined;
        }
        await saveStoreToDisk(store, persistPath);
      });
    }
  },
  { name: 'memory-store' },
);
