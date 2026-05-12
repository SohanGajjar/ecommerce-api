# ecommerce-api

HTTP API for cart, checkout, discounts, and admin reporting. This repository is being built in incremental chunks; the current milestone covers **project foundation** only (routing, configuration, error handling, in-memory store hook).

## Requirements

- Node.js 20.10+ (see `.nvmrc` for the team default)

## Quick start

```bash
cd ecommerce-api
cp .env.example .env
npm install
npm run dev
```

Smoke the service:

```bash
curl -s http://localhost:3000/v1/health | jq
```

## Scripts

| Script            | Purpose                          |
| ----------------- | -------------------------------- |
| `npm run dev`     | Watch mode via `tsx`             |
| `npm run build`   | Emit `dist/` with `tsc`          |
| `npm start`       | Run compiled output              |
| `npm run typecheck` | `tsc --noEmit`                |
| `npm run lint`    | ESLint (strict TypeScript rules) |
| `npm run format`  | Prettier write                   |
| `npm test`        | Vitest unit + integration smoke  |

## Configuration

Environment variables are validated with Zod at startup. See `.env.example` for the supported set and defaults.

## Documentation

- `ARCHITECTURE.md` — structural overview and extension points for upcoming features.
