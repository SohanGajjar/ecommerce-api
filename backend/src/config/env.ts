import { config as loadDotenv } from 'dotenv';
import type { RawEnv } from './env.schema.js';
import { parseRawEnv } from './env.schema.js';

export type AppEnv = RawEnv;

let cached: AppEnv | undefined;

// memoized; tests hit resetEnvCache() when they mutate process.env
export function getEnv(overrides?: NodeJS.ProcessEnv): AppEnv {
  if (cached && !overrides) {
    return cached;
  }

  if (!overrides) {
    loadDotenv();
  }

  const source = overrides ?? process.env;
  const parsed = parseRawEnv(source);

  if (!overrides) {
    cached = parsed;
  }

  return parsed;
}

export function resetEnvCache(): void {
  cached = undefined;
}
