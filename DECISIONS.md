# Architecture Decisions

Design notes for reviewers and future maintainers.

---

## Decision: In-memory store instead of a database

**Context:** The assignment needed carts, orders, discount tracking, and admin stats — but didn't say anything about how to persist data. I had to pick something.

**Options Considered:**
- Option A: SQLite or Postgres with migrations
- Option B: A plain `Map`-based store living in process memory

**Choice:** Option B — a `MemoryStore` attached to the app instance.

**Why:** Honestly, the simplest reason is that it just works out of the box. No Docker, no connection strings, no migration files — anyone grading this can clone it and run `npm install && npm test` and it works. I also made sure the store sits behind its own small API, so if someone wanted to swap it out for Redis or Postgres later, they'd only need to touch the store layer, not the route handlers. There's still no real DB: restart (or production) means empty store, except in **development** where we also snapshot the store to **`backend/.ecommerce-memory.json`** so `tsx watch` doesn't wipe carts/orders every save — that's local convenience only, called out in the README.

---

## Decision: Fastify over Express

**Context:** Needed a Node HTTP framework. Express is the obvious default, but I wanted built-in request validation without bolting on extra libraries.

**Options Considered:**
- Option A: Express with manual validation
- Option B: Fastify with JSON Schema on routes

**Choice:** Fastify.

**Why:** I've used both and Fastify's schema-based validation just saves a lot of repetitive code. You define the shape of the request once and it handles rejecting bad input for you — no need to pull in Zod or Joi just for that. The plugin system also made attaching the in-memory store cleanly to the app really straightforward. It's a slightly steeper learning curve than Express if you're new to it, but for this size of project the payoff is worth it.

---

## Decision: How nth-order coupons are generated and deduplicated

**Context:** Every nth completed order should trigger a new discount code. The tricky part was making sure the same milestone doesn't accidentally mint two codes — for example if checkout and the admin endpoint both fire around the same time.

**Options Considered:**
- Option A: A separate "pending queue" that only the admin endpoint processes
- Option B: Track which order counts have already had a coupon issued, and just check that before creating a new one

**Choice:** Option B — one shared `resolveNthOrderCoupon` used by checkout and admin. Eligible when `orderCount % n === 0`. The **issued log** is the source of truth: if there's already a row for that `atOrderNumber`, we return **`already_issued`** with the same coupon (no second mint). There's also a milestone list in the store; if it says "done" but the log row is missing — e.g. bad snapshot — we strip that orphan and mint again instead of returning "not eligible." Checkout puts **`rewardCoupon`** on the JSON for both a fresh mint and **`already_issued`** so the client still sees the code.

**Why:** Order count only ever goes up, which keeps the model simple. Both paths call the same function so behaviour stays aligned. In a real multi-server setup you'd want a DB unique constraint for races; single process is enough here and easy to test.

---

## Decision: Coupons are single-use, globally

**Context:** The brief said discount codes should work once. I needed to decide what "once" actually means — once per customer, or once full stop.

**Options Considered:**
- Option A: Track usage per customer (would need auth/sessions — out of scope)
- Option B: Global redemption list — once any order uses a code, it's gone

**Choice:** Option B.

**Why:** There's no login or user identity in this project, so per-customer tracking wasn't really on the table. A global redeemed list is simple and matches the spirit of "one code, one discount." I also made sure that a redeemed code returns a specific `DISCOUNT_ALREADY_USED` error rather than just "invalid code" — so if you're debugging, you know the code was real, just already burned. Two people sharing a code won't work, but that feels intentional for this kind of system.

---

## Decision: Discount code format — `NTH-` prefix + random hex

**Context:** Generated codes needed to be unique, readable, and visually distinct from any static seed codes like `WELCOME10`.

**Options Considered:**
- Option A: Full UUIDs
- Option B: `NTH-` prefix + 8 random hex characters
- Option C: Simple sequential numbers

**Choice:** Option B.

**Why:** UUIDs work but they're ugly and hard to read out loud. Sequential numbers are clean but feel too guessable. The `NTH-` prefix immediately tells you in logs or the admin panel that this was a system-generated milestone code, not a manually created one. The 8 hex chars give more than enough uniqueness for this scale, and I still check for collisions against existing codes before accepting one. It's not cryptographically secret, but these are percentage-off codes, not passwords.

---

## Decision: Folder structure — `routes/`, `services/`, `store/`, `modules/`, `tests/`

**Context:** Wanted the code to be easy to navigate without over-engineering it into something that feels like a framework.

**Options Considered:**
- Option A: Everything grouped into feature modules only
- Option B: A hybrid — `routes` and `services` for the main HTTP + logic flow, `modules/` for self-contained pieces like checkout math

**Choice:** Option B.

**Why:** The rule I tried to follow: if it touches HTTP (parsing request, sending response), it lives in `routes/`. If it's business logic that could run in a test without Fastify being involved, it lives in `services/` or `modules/`. That separation made writing unit tests much easier — I could just import a function and call it directly. `tests/unit` and `tests/integration` are split so the fast pure-logic checks stay fast. It means imports cross a few folders, but I'd rather have that than a 400-line route file.

---

## Decision: Vitest for testing

**Context:** Needed a test runner that works well with TypeScript and doesn't require a lot of config to get going.

**Options Considered:**
- Option A: Jest + supertest
- Option B: Vitest + Fastify's built-in `inject()`

**Choice:** Vitest.

**Why:** It's ESM-native and the TypeScript support just works without extra babel config. Fastify's `inject()` method lets you fire HTTP requests against the app in tests without actually binding to a port — which means tests run faster and you never get port conflicts when running in parallel. Jest is totally fine too, but Vitest felt like the cleaner choice for a modern TS project.