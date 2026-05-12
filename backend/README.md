# ecommerce-backend

Fastify service backing the storefront: catalog, checkout (with discount validation), and health checks.

## Commands

```bash
npm install
npm run dev
npm test
```

## Configuration

See `.env.example`. `CORS_ORIGINS` should list every browser origin that will call the API directly (comma-separated). For the default Vite dev server, `http://localhost:5173` is already the default.

When developing the React app with the Vite proxy (`/v1` → `http://127.0.0.1:3000`), the browser talks to the Vite origin and the proxy forwards server-to-server, so CORS is less critical—but production SPAs still need explicit origins.

## HTTP surface (v1)

| Method | Path | Purpose |
| ------ | ---- | ------- |
| `GET` | `/v1/health` | Liveness + basic diagnostics |
| `GET` | `/v1/products` | Catalog listing |
| `POST` | `/v1/checkout` | Price cart lines, validate `discountCode`, persist order summary in memory |

## Deeper docs

- `ARCHITECTURE.md` — module layout and error contract
