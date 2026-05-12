# ecommerce-frontend

React + Vite storefront for the ecommerce exercise.

## Commands

```bash
npm install
npm run dev
npm run build
```

## API wiring

- **Local dev:** Vite proxies `/v1` to `http://127.0.0.1:3000`, so start the backend first (`npm run dev -w backend` from the repo root).
- **Deployed static builds:** set `VITE_API_BASE_URL` to the public API origin (see `.env.example`).

## Stack

- React 19 + TypeScript
- React Router for navigation
- TanStack Query for server state (`/v1/health`, `/v1/products`, `/v1/checkout`)
- Cart state is persisted in `localStorage` until checkout succeeds
