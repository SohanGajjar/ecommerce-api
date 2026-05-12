# Ecommerce API & storefront (monorepo)

Fastify + TypeScript API and a small React (Vite) shop. There’s no database: everything lives in a process-local **`MemoryStore`**. Restart the server and it’s gone — **except** in development, where the store is also written to **`backend/.ecommerce-memory.json`** (gitignored) so `tsx watch` doesn’t wipe carts/orders every save.

## Tech stack

| Area | Stack |
| ---- | ----- |
| API | Node 20+, Fastify 5, JSON Schema on routes |
| Config | `dotenv` + Zod (`backend/src/config/env.schema.ts`) |
| UI | React 19, React Router 7, TanStack Query, Vite 8 |
| Tests | Vitest (`backend/tests/`, `backend/src/**/*.spec.ts`) |

## Install & run locally

**Node ≥ 20.10** (`backend/.nvmrc`).

```bash
npm install
npm run dev
```

That runs backend + frontend together via **`concurrently`**. If the API fails to start (bad port, crash on boot), **`--kill-others-on-fail`** stops Vite too so you’re not staring at a UI that proxies to nothing.

- **API (dev):** `http://127.0.0.1:3040` — `backend`’s `npm run dev` script sets `PORT=3040` on purpose so whatever random thing is squatting on **3000** doesn’t block you.
- **API (prod / `npm start`):** uses **`PORT`** from env (default **3000** in the schema / `.env.example`).
- **UI:** `http://localhost:5173` — Vite proxies **`/v1`** → **3040** (see `frontend/vite.config.ts`).

Run them separately:

```bash
npm run dev -w backend   # still 3040
npm run dev -w frontend
```

**Env:** Copy `backend/.env.example` → `backend/.env` for overrides. For a built SPA talking to a remote API, set **`VITE_API_BASE_URL`** on the frontend.

### Storefront behaviour (quick)

- Cart: **`localStorage`** until checkout succeeds, then it clears.
- Receipt: React Router passes checkout JSON in **`location.state`**; the app also stashes it in **`sessionStorage`** so a refresh on the order page doesn’t lose everything.
- Every **`DISCOUNT_EVERY_N_ORDERS`**‑th successful checkout (default **5**) returns **`rewardCoupon`** (`NTH-…` code). The UI shows an extra step so that isn’t easy to miss.

## Tests & quality

```bash
npm test                 # backend Vitest (unit + integration)
npm run lint
npm run typecheck
npm run build
```

- `backend/tests/unit/` — pure logic (checkout, cart, nth coupon, stats, redemptions, store snapshots)
- `backend/tests/integration/` — Fastify `inject()` against the real app wiring

## API base path

Everything JSON is under **`/v1`**.

**curl examples below use port `3040`** — that matches `npm run dev -w backend`. If you’re on **`npm start`** with `PORT=3000`, swap the port in the URL.

### Error shape

Non‑2xx:

```json
{
  "error": {
    "code": "DISCOUNT_INVALID",
    "message": "Discount code is not valid",
    "requestId": "…",
    "details": {}
  }
}
```

(`requestId` might be missing in tests; `details` only on some 4xx.)

---

## API reference

### `GET /v1/health`

Ping + tiny diagnostics (`storeKeys` is basically “did the store plugin run?”).

**`200` example**

```json
{
  "status": "ok",
  "uptimeSeconds": 42,
  "env": "development",
  "storeKeys": 3
}
```

```bash
curl -s http://127.0.0.1:3040/v1/health | jq
```

---

### `GET /v1/products`

Hard-coded catalog (same SKUs checkout validates).

```bash
curl -s http://127.0.0.1:3040/v1/products | jq
```

---

### `POST /v1/cart/add`

Server-side cart. Send `cartId` from a previous response to keep the same basket; omit it to get a new id.

**Body**

```json
{
  "productId": "sku-mug",
  "quantity": 2,
  "cartId": "optional-existing-cart-id"
}
```

**`200`**

```json
{
  "cartId": "550e8400-e29b-41d4-a716-446655440000",
  "lines": [{ "productId": "sku-mug", "quantity": 2 }]
}
```

**`400`** `UNKNOWN_PRODUCT` if the SKU isn’t in the catalog.

```bash
curl -s -X POST http://127.0.0.1:3040/v1/cart/add \
  -H 'Content-Type: application/json' \
  -d '{"productId":"sku-mug","quantity":1}' | jq
```

---

### `POST /v1/checkout`

Completes an order. Body must have **exactly one** of:

- **`cartId`** — server cart from `/cart/add` (cleared on success), or  
- **`items`** — inline lines (what the bundled React app sends)

Optional **`discountCode`**. Codes are **single-use globally** after a successful order.

**Inline example**

```json
{
  "items": [{ "productId": "sku-mug", "quantity": 1 }],
  "discountCode": "WELCOME10"
}
```

**`200` example**

```json
{
  "orderId": "…",
  "lines": [
    {
      "productId": "sku-mug",
      "name": "Ceramic camp mug",
      "quantity": 1,
      "unitPriceCents": 2499,
      "lineTotalCents": 2499
    }
  ],
  "subtotalCents": 2499,
  "discountPercent": 10,
  "discountCents": 250,
  "totalCents": 2249,
  "discountCodeApplied": "WELCOME10",
  "rewardCoupon": null
}
```

On every **N**th completed order (see **`DISCOUNT_EVERY_N_ORDERS`**, default **5**), **`rewardCoupon`** is set, e.g. `{ "code": "NTH-AB12CD34", "percentOff": 20 }`. Static seed codes live in `backend/src/modules/orders/discounts.ts` (`WELCOME10`, `VIP15`).

| Status | `code` | When |
| ------ | ------ | ---- |
| 400 | `INVALID_CHECKOUT_BODY` | Both `cartId` and `items`, or neither |
| 400 | `EMPTY_CART` | Server cart has no lines |
| 400 | `UNKNOWN_PRODUCT` | Bad SKU |
| 400 | `DISCOUNT_INVALID` | Unknown code |
| 400 | `DISCOUNT_ALREADY_USED` | Code already used |
| 400 | `INVALID_QUANTITY` | Bad quantity |

```bash
curl -s -X POST http://127.0.0.1:3040/v1/checkout \
  -H 'Content-Type: application/json' \
  -d '{"items":[{"productId":"sku-mug","quantity":1}],"discountCode":"WELCOME10"}' | jq
```

---

### `GET /v1/admin/stats`

Rollups + discount list.

If **`ADMIN_API_TOKEN`** is set, send **`Authorization: Bearer <token>`**.

```bash
curl -s http://127.0.0.1:3040/v1/admin/stats | jq
curl -s http://127.0.0.1:3040/v1/admin/stats \
  -H "Authorization: Bearer $ADMIN_API_TOKEN" | jq
```

---

### `POST /v1/admin/generate-discount`

Same nth-order minting logic as checkout. Idempotent: if that milestone already has a row in the issued log, you get **`alreadyIssued: true`** and the same code.

```bash
curl -s -X POST http://127.0.0.1:3040/v1/admin/generate-discount | jq
```

### `POST /v1/admin/discounts/generate`

Alias of the above — kept because an older curl used that path.

---

## Environment variables

| Variable | Default | Notes |
| -------- | ------- | ----- |
| `PORT` | `3000` | **`npm run dev -w backend` ignores this** and binds **3040** via the script |
| `HOST` | `0.0.0.0` | |
| `NODE_ENV` | `development` | Dev store snapshot only when `development` |
| `LOG_LEVEL` | `info` | |
| `CORS_ORIGINS` | `http://localhost:5173` | Comma-separated |
| `DISCOUNT_EVERY_N_ORDERS` | `5` | Milestone interval |
| `DISCOUNT_NTH_PERCENT_OFF` | `20` | % for generated codes |
| `ADMIN_API_TOKEN` | _(empty)_ | Set → bearer required on admin routes |

Full list in **`backend/.env.example`**.

## Postman / clients

Base URL for local dev (backend workspace dev script): **`http://127.0.0.1:3040/v1`**.  
For a production-style run with default **`PORT`**, use **`http://127.0.0.1:3000/v1`** instead.

## Further reading

- **`DECISIONS.md`** — why certain trade-offs were made  
- **`backend/ARCHITECTURE.md`** — backend module map + boot diagram  
