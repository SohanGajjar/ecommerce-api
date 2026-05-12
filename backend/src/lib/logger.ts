import type { AppEnv } from '../config/env.js';
import { getEnv } from '../config/env.js';

export type LoggerBindings = Record<string, string | number | boolean | null | undefined>;

/**
 * Minimal logger surface so routes and services do not depend on Pino types directly.
 * Fastify's `app.log` satisfies this shape at runtime.
 */
export interface AppLogger {
  child(bindings: LoggerBindings): AppLogger;
  fatal(obj: unknown, msg?: string): void;
  error(obj: unknown, msg?: string): void;
  warn(obj: unknown, msg?: string): void;
  info(obj: unknown, msg?: string): void;
  debug(obj: unknown, msg?: string): void;
  trace(obj: unknown, msg?: string): void;
}

export function redactHeaderValue(value: string | undefined): string | undefined {
  if (!value) {
    return value;
  }
  if (value.length <= 8) {
    return '[redacted]';
  }
  return `${value.slice(0, 4)}…${value.slice(-2)}`;
}

export function createStartupLogBindings(env: AppEnv): LoggerBindings {
  return {
    env: env.NODE_ENV,
    port: env.PORT,
    host: env.HOST,
  };
}

export function logLevelFromEnv(): AppEnv['LOG_LEVEL'] {
  return getEnv().LOG_LEVEL;
}
