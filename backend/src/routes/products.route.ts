import type { FastifyInstance } from 'fastify';

import { CATALOG_PRODUCTS } from '../modules/catalog/catalog.js';

export async function registerProductRoutes(instance: FastifyInstance): Promise<void> {
  instance.get('/products', {
    schema: {
      response: {
        200: {
          type: 'object',
          required: ['products'],
          properties: {
            products: {
              type: 'array',
              items: {
                type: 'object',
                required: ['id', 'name', 'description', 'priceCents'],
                properties: {
                  id: { type: 'string' },
                  name: { type: 'string' },
                  description: { type: 'string' },
                  priceCents: { type: 'number' },
                },
              },
            },
          },
        },
      },
    },
    handler: async () => {
      return { products: [...CATALOG_PRODUCTS] };
    },
  });
}
