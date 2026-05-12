# Ecommerce store (monorepo)

This repository contains a **Fastify** HTTP API under `backend/` and a **React + Vite** storefront under `frontend/`.

## Prerequisites

- Node.js 20.10+ (see `backend/.nvmrc`)

## Install

From the repository root:

```bash
npm install
```

npm workspaces link `backend` and `frontend` dependencies.

## Develop

Run API and UI together (API on port **3000**, UI on **5173** with `/v1` proxied to the API):

```bash
npm run dev
```

Or run each workspace in its own terminal:

```bash
npm run dev -w backend
npm run dev -w frontend
```

### Environment

- **Backend:** copy `backend/.env.example` → `backend/.env` (optional; defaults work for local dev).
- **Frontend:** optional `frontend/.env` with `VITE_API_BASE_URL` when the UI is not served behind the dev proxy (for example a deployed static build talking to a remote API).

## Quality gates

```bash
npm test
npm run lint
npm run typecheck
npm run build
npm run format
```

## Documentation

- `backend/README.md` — API-specific notes
- `backend/ARCHITECTURE.md` — backend layering and extension points
