# Frontend

Vite + React UI for the store.

```bash
npm install
npm run dev
npm run build
```

API calls go to `/v1/...`. In dev, Vite proxies that to `http://127.0.0.1:3000` — start the backend first. For a static deploy, set `VITE_API_BASE_URL` (see `.env.example`).

React Router, TanStack Query for fetching, cart lives in `localStorage` until checkout clears it.
