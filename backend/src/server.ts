import { getEnv } from './config/env.js';
import { createStartupLogBindings } from './lib/logger.js';
import { buildApp } from './app.js';

async function main(): Promise<void> {
  const env = getEnv();
  const app = await buildApp({ env });

  try {
    await app.listen({ host: env.HOST, port: env.PORT });
    app.log.info(createStartupLogBindings(env), 'listening');
  } catch (err) {
    app.log.fatal(err, 'failed to bind port');
    const code = err && typeof err === 'object' && 'code' in err ? (err as NodeJS.ErrnoException).code : undefined;
    if (code === 'EADDRINUSE') {
      // pino json is easy to miss in concurrently; yell on stderr too
      console.error(
        `\n[backend] ${String(env.PORT)} is taken — this process never bound.\n` +
          `Vite might still be up; /v1 would talk to whatever stole the port.\n` +
          `See: lsof -nP -iTCP:${String(env.PORT)} -sTCP:LISTEN\n`,
      );
    }
    await app.close();
    // eslint-disable-next-line n/no-process-exit -- need non-zero so concurrently tears down vite
    process.exit(1);
  }
}

void main();
