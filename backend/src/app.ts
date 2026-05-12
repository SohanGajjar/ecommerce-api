import { randomUUID } from 'node:crypto';

import Fastify from 'fastify';
import type { FastifyInstance } from 'fastify';

import type { AppEnv } from './config/env.js';
import { getEnv } from './config/env.js';
import { formatErrorResponse, sendError } from './http/error-response.js';
import { registerPlugins } from './plugins/index.js';
import { registerRoutes } from './routes/index.js';

export interface BuildAppOptions {
  env?: AppEnv;
  // tests disable this so request ids don't flap between snapshots
  disableRequestId?: boolean;
}

// shared by server.ts and vitest inject() — no listen()
export async function buildApp(options: BuildAppOptions = {}): Promise<FastifyInstance> {
  const env = options.env ?? getEnv();

  const app = Fastify({
    logger: {
      level: env.LOG_LEVEL,
    },
    ...(options.disableRequestId
      ? {}
      : {
          genReqId: () => randomUUID(),
        }),
  });

  await app.register(registerPlugins, { env });
  await registerRoutes(app, env);

  app.setErrorHandler(async (error, request, reply) => {
    if (reply.sent) {
      return;
    }

    const body = formatErrorResponse(request, error);
    await sendError(reply, body);
  });

  return app;
}
