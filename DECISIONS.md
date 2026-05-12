# Architecture decisions

Informal notes for anyone reading the code later — not gospel, just what I was thinking.

## In-memory store (no database)

**Context:** The project needed carts, orders, discount redemptions, and admin stats without standing up Postgres or SQLite for a demo.

**Looked at:**  
(1) SQLite/Postgres + migrations  
(2) A `Map` in process memory behind a small interface

**Went with:** (2) — `MemoryStore` hung off Fastify as `app.store`.

**Why:** Clone, `npm install`, `npm test`, done. No Docker, no connection strings. Routes talk to the store through normal functions; swapping in Redis or a real DB later is mostly “replace the store,” not rewrite every handler. The trade-off is obvious: **restart = empty**, which is fine for this scope.

**Add-on (dev only):** when `NODE_ENV` is `development`, the store is written to **`backend/.ecommerce-memory.json`** on a short debounce + on shutdown. That way `tsx watch` restarts don’t throw away order counts and nth-order state every time you save a file. It’s not production persistence — just saves frustration locally. File is gitignored.

## Fastify instead of Express

**Context:** Needed a Node HTTP layer with validation that doesn’t turn into hand-written `if` trees.

**Looked at:** Express + ad hoc validation vs Fastify + JSON Schema on routes.

**Picked Fastify.** Schema on the route gives you cheap request/response contracts and Fastify’s plugin story made attaching CORS + the shared store feel clean. Slightly more to learn than Express if you’ve never touched it, but for this size it paid off.

## Nth-order coupons: who mints, how we don’t double-mint

**Context:** Every **N**th completed order should surface a new **`NTH-…`** code. Checkout and **`POST /admin/generate-discount`** both need to hit the same rules without inventing duplicate codes.

**Looked at:** A queue only the admin drains vs “one function both call.”

**Went with:** a single **`resolveNthOrderCoupon(store, env, orderCount)`** used everywhere.

**How it actually works (current code):**

- Eligible when **`orderCount % N === 0`**.
- The **issued log** (array in the store) is the source of truth: if there’s already an entry for that **`atOrderNumber`**, we return **`already_issued`** with the same coupon — no second mint.
- There’s also a **milestone list** in the store for bookkeeping. If it ever says “milestone done” but the log row is missing (bad snapshot, partial write, whatever), we **strip that orphan milestone** and mint again instead of silently returning “not eligible.” That was a real footgun before.
- Checkout puts **`rewardCoupon`** on the JSON for both **fresh mint** and **already_issued** so the client always sees the code on milestone orders.

**Caveat:** Single process only. Multi-instance you’d want a DB unique constraint or similar; not in scope here.

## Single-use coupons, globally

**Context:** Codes should only burn once; there’s no login, so “once per user” wasn’t on the table.

**Looked at:** Per-customer tracking vs one global redeemed set.

**Chose global.** After a successful checkout that applied a code, we append it to a redeemed list. If you try again, you get **`DISCOUNT_ALREADY_USED`** instead of **`DISCOUNT_INVALID`**, so you know the code was real and is just spent.

## `NTH-` + random hex for generated codes

**Context:** Generated codes should be obviously different from marketing strings like **`WELCOME10`**, still readable, and unlikely to collide.

**Looked at:** Full UUIDs, `NTH-` + 8 hex chars, sequential numbers.

**Chose `NTH-` + 8 hex (from 4 random bytes).** UUIDs are ugly to read aloud; sequential IDs feel guessable. Prefix makes log grep and admin UIs obvious. We loop a few times if collision (shouldn’t happen). Not a secret — it’s a discount string, not a password.

## Repo layout: `routes/`, `services/`, `modules/`, `store/`, `tests/`

**Context:** Keep navigation obvious without pretending this is a microservices monolith.

**Looked at:** Pure feature folders vs hybrid.

**Hybrid:** HTTP glue in **`routes/`**; stuff you can unit test without Fastify in **`services/`** and **`modules/`**; **`store/`** is the dumb bag of keys. **`tests/unit`** vs **`tests/integration`** so fast tests stay fast. Imports cross folders a bit — I’ll take that over 400-line route files.

## Vitest

**Context:** TypeScript tests without fighting Jest + ESM.

**Vitest + Fastify `inject()`** — no real `listen()` in integration tests, so no port fights and runs stay quick. Jest would’ve been fine; this felt lighter for TS + ESM.

## Dev API on port 3040 + strict `npm run dev`

**Context:** Port **3000** is the default in a million tutorials — something is *always* listening there locally. The backend was “failing” to bind while Vite still ran; the UI looked fine but hit a **stale** process on 3000 with none of the current behaviour.

**What we did:**

- **`backend/package.json`** `dev` script sets **`PORT=3040`** (shell wins over `.env` for `PORT` thanks to dotenv not overriding).
- **Vite** proxies **`/v1`** to **3040**.
- Root **`npm run dev`** uses **`concurrently --kill-others-on-fail`** so if the API exits non‑zero, the frontend dies too — harder to miss a broken backend.

Not a “production” decision; just local ergonomics.
