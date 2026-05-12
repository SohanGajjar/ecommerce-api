# Architecture

This service follows a **layered modular monolith** layout: HTTP adapters are thin, configuration is validated up front, and shared infrastructure (such as the in-memory store) is registered explicitly so future domain modules can attach without rewiring the bootstrap path.

## Runtime flow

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
  routes --> checkout["POST /v1/checkout"]
```

## Folder map

| Path | Role |
| ---- | ---- |
| `src/server.ts` | Process entry: load env, build app, listen for traffic. |
| `src/app.ts` | Composition root: Fastify instance, plugin registration, global error handler. |
| `src/config/` | Environment parsing and caching (`zod` schemas live next to loaders). |
| `src/plugins/` | Cross-cutting Fastify plugins (`@fastify/sensible`, CORS, memory store). |
| `src/routes/` | HTTP route registration grouped by version prefix (`/v1`). |
| `src/modules/` | Domain-oriented code (catalog seeds, checkout math, discount tables). |
| `src/http/` | Request/response helpers that are not route-specific (error payload shaping). |
| `src/lib/` | Pure utilities (`AppError`, `Result`) usable from domain code without importing Fastify. |
| `src/infrastructure/` | Adapters for external-ish concerns; today this is the in-process `MemoryStore`. |

Upcoming work (admin reporting, richer discount issuance) should extend **`src/modules/<bounded-context>/`** while keeping Fastify handlers as thin translators.

## Extension points (by design)

1. **Plugins** — Add authentication, metrics, or rate limiting as new Fastify plugins registered from `src/plugins/index.ts` in a documented order.
2. **Routes** — Prefer `app.register(childRouter, { prefix: '/v1/cart' })` per module instead of a single monolithic route file.
3. **Memory store** — `app.store` is the shared key-value surface for repositories until a database is introduced; swapping persistence later means replacing repository implementations, not HTTP handlers.
4. **Errors** — Throw `AppError` for operational failures; the global handler maps them to stable JSON `{ error: { code, message, requestId?, details? } }`.

## Error contract

Clients should rely on:

- `error.code` — stable machine identifier (for example `NOT_FOUND`).
- `error.message` — human-readable summary safe for 4xx responses.
- `error.requestId` — present when request correlation IDs are enabled (default in `buildApp`).

5xx responses intentionally return a generic message while the structured cause is logged server-side.

## Tooling choices

- **Fastify** — Predictable performance, first-class schema support, and a plugin model that matches how we want to grow the codebase.
- **Zod for env only (today)** — Startup fails fast on misconfiguration; route request validation can adopt Zod or JSON Schema in a later chunk consistently with team preference.
- **Vitest** — Fast feedback for pure helpers and lightweight `inject()` integration tests without standing up a port.

## Operational notes

- Logging level is controlled with `LOG_LEVEL` and aligns with Pino severity names.
- `GET /v1/health` is intentionally minimal: process liveness plus a cheap check that the memory store plugin mounted (`storeKeys`).
