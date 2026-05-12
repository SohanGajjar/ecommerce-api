import { z } from 'zod';

const rawEnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  HOST: z.string().min(1).default('0.0.0.0'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  LOG_LEVEL: z
    .enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'])
    .default('info'),
  CORS_ORIGINS: z.string().default('http://localhost:5173'),

  DISCOUNT_EVERY_N_ORDERS: z.coerce.number().int().min(1).default(5),
  DISCOUNT_NTH_PERCENT_OFF: z.coerce.number().int().min(1).max(99).default(20),

  // empty = admin routes open (fine for local)
  ADMIN_API_TOKEN: z.string().default(''),
});

export type RawEnv = z.infer<typeof rawEnvSchema>;

export function parseRawEnv(input: NodeJS.ProcessEnv): RawEnv {
  return rawEnvSchema.parse(input);
}
