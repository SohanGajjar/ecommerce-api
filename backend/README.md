# Backend (Fastify)

Implementation lives under `src/`. **Full API docs, curl examples, and env tables** are in the repo root [`README.md`](../README.md).

## Scripts

```bash
npm install
npm run dev
npm test
npm run lint
npm run typecheck
```

## Quick route index (`/v1`)

| Method | Path |
| ------ | ---- |
| GET | `/health` |
| GET | `/products` |
| POST | `/cart/add` |
| POST | `/checkout` |
| GET | `/admin/stats` |
| POST | `/admin/generate-discount` |
| POST | `/admin/discounts/generate` (alias) |

See also [`ARCHITECTURE.md`](./ARCHITECTURE.md) and [`DECISIONS.md`](../DECISIONS.md).
