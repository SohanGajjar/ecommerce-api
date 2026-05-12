# Backend layout

Nothing fancy: thin routes, env validated at startup, domain-ish code under `modules/`. The in-memory store is a stand-in until there’s persistence.

## Boot sequence

```mermaid
flowchart TD
  serverTs["server.ts"] --> env["getEnv()"]
  serverTs --> buildApp["buildApp()"]
  buildApp --> plugins["registerPlugins()"]
  buildApp --> routes["registerRoutes()"]
  buildApp --> err["setErrorHandler()"]
  plugins --> cors["@fastify/cors"]
  plugins --> mem["memory-store plugin"]
  routes --> health["GET /v1/health"]
  routes --> products["GET /v1/products"]
  routes --> cart["POST /v1/cart/add"]
  routes --> checkout["POST /v1/checkout"]
  routes --> admin["GET /v1/admin/stats"]
  routes --> gen["POST /v1/admin/generate-discount"]
```

## Where things live

| Folder | What |
| ------ | ---- |
| `src/server.ts` | `listen()` |
| `src/app.ts` | build Fastify, plugins, routes, error handler |
| `src/config/` | zod schema + `getEnv()` cache |
| `src/plugins/` | sensible, cors, `app.store` |
| `src/routes/` | versioned under `/v1` |
| `src/modules/` | catalog seed, pure checkout math, nth coupons, redemptions, order rows |
| `src/services/` | cart orchestration, admin stats aggregation (testable without HTTP) |
| `src/http/` | JSON error shape |
| `src/lib/` | `AppError`, `Result` helpers |
| `src/store/` | `MemoryStore` (process-local persistence) |
| `tests/unit`, `tests/integration` | Vitest suites |

New features: add code under `modules/<area>/`, register routes in small files instead of one giant router.

## Errors

Handlers throw `AppError` for business failures. Everything else goes through the global handler and comes back as:

`{ error: { code, message, requestId?, details? } }`

4xx: use the message. 5xx: generic text to the client; log the real stack on the server.

## Stack notes

Fastify + JSON schemas on routes, zod for env only, vitest + `inject()` for API tests. `LOG_LEVEL` follows Pino’s levels.

Health returns uptime + `storeKeys` so you can tell the store plugin actually mounted.

## Discounts

Static codes live in `modules/orders/discounts.ts`. Every **N** completed checkouts (env `DISCOUNT_EVERY_N_ORDERS`) mints a random `NTH-…` code at **x**% off (`DISCOUNT_NTH_PERCENT_OFF`); it is stored next to orders and merged into checkout validation. Successful checkouts record redeemed codes in `discount-redemptions.ts` (single global use). Admin `GET /admin/stats` uses `services/stats.service.ts`; `POST /admin/generate-discount` (alias `/admin/discounts/generate`) is idempotent per milestone. Optional `ADMIN_API_TOKEN` gates admin routes.
