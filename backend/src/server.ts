import { getEnv } from './config/env.js';
import { createStartupLogBindings } from './lib/logger.js';
import { buildApp } from './app.js';

async function main(): Promise<void> {
  const env = getEnv();
  const app = await buildApp({ env });

  try {
    await app.listen({ host: env.HOST, port: env.PORT });
    app.log.info(createStartupLogBindings(env), 'HTTP server listening');
  } catch (error) {
    app.log.fatal(error, 'Failed to start HTTP server');
    process.exitCode = 1;
    await app.close();
  }
}

void main();
