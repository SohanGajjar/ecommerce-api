import { z } from 'zod';

/**
 * Raw environment variables as read from `process.env`.
 * Centralizing reads here makes testing and validation predictable.
 */
const rawEnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  HOST: z.string().min(1).default('0.0.0.0'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  LOG_LEVEL: z
    .enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'])
    .default('info'),
  /**
   * Comma-separated list of allowed browser origins for CORS (e.g. the Vite dev server).
   */
  CORS_ORIGINS: z.string().default('http://localhost:5173'),
});

export type RawEnv = z.infer<typeof rawEnvSchema>;

export function parseRawEnv(input: NodeJS.ProcessEnv): RawEnv {
  return rawEnvSchema.parse(input);
}
