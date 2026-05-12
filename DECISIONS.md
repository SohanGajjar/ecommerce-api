# Architecture decisions

---

## Decision: Centralized `MemoryStore` vs ad hoc state in handlers

**Context:** Everything touches the same blob of state eventually: carts, orders, which codes got burned, dynamically minted `NTH-*` strings, plus whatever admin stats needs to sum up. It all has to stay in sync no matter which route fired.

**Options Considered:**
- Option A: A `Map` here, an object there, pass references between handlers and hope nobody clones wrong
- Option B: One `MemoryStore` (really a keyed `Map`), hung off Fastify as `app.store`, and thin helpers that know the key names

**Choice:** Option B.

**Why:** When something’s wrong you want one place to grep, not five. Routes stay boring, which is good. Swapping in Redis or a real DB later means replacing the store, not rewriting every handler. Side note: in dev I also persist that store to a JSON file so `tsx watch` doesn’t nuke your order count every save — that’s a convenience layer, not the architecture.

---

## Decision: Checkout pricing as pure functions + `Result` instead of throwing everywhere

**Context:** Checkout is the gnarliest bit of domain logic: line validation, catalog lookup, one discount code, money rounding, error cases that aren’t “the server exploded.”

**Options Considered:**
- Option A: Do it all in the route, throw `AppError` when something looks off
- Option B: `computeCheckout` returns `Result` (`ok` / `err`) for the expected failures; the route just translates `err` to status + code

**Choice:** Option B.

**Why:** I can import `computeCheckout` in a unit test and hit the weird cases without booting Fastify or fighting a port. Integration tests still bash the real `POST /v1/checkout`. I used the same idea elsewhere where it made sense (nth-order helper, redemptions, stats).

---

## Decision: Fastify over Express

**Context:** Pick a Node HTTP stack I wouldn’t regret on a small API with a shared store plugin.

**Options Considered:**
- Option A: Express + hand-rolled validation (or piling on middleware)
- Option B: Fastify + JSON Schema on routes

**Choice:** Option B.

**Why:** Stating the body shape on the route catches garbage early and doubles as documentation. Env vars are different: those go through Zod once at startup in `env.schema.ts`. Plugins made CORS + the memory store feel less hacky than bolting everything onto `app` by hand.

---

## Decision: One nth-order resolver + issued log as source of truth

**Context:** Checkout can mint a milestone coupon on the response. Admin can also hit “generate.” Those two can’t disagree on what code exists for order #5 vs order #10.

**Options Considered:**
- Option A: Only admin mints; checkout only reads back (easy to get out of sync with reality)
- Option B: One function `resolveNthOrderCoupon(...)` everywhere; append to an **issued log** keyed by `atOrderNumber`; if that row exists, return `already_issued` and the same coupon — no second mint

**Choice:** Option B, plus a small milestone list that’s basically bookkeeping. If the list says “we already did order 15” but the log row is missing (weird partial state), I strip the orphan and mint again instead of returning nothing and confusing everyone. Checkout also puts `rewardCoupon` on the response for both a brand-new mint and `already_issued` so the UI doesn’t go blank on retries.

**Why:** One code path, no drift. Order count only goes up so the milestone math stays dumb in a good way. If this ever ran on multiple machines you’d need real locking; single process gets away with it.

---

## Decision: Global single-use list for discount codes

**Context:** A code that already discounted an order shouldn’t work again. There’s no login, so “per customer” isn’t a thing unless you fake it.

**Options Considered:**
- Option A: Track by cart id or session (flaky, easy to misunderstand)
- Option B: One global “redeemed codes” list in the store

**Choice:** Option B.

**Why:** Brutally simple. Used codes surface as `DISCOUNT_ALREADY_USED` instead of looking like a typo (`DISCOUNT_INVALID`), which saved me time while testing.

---

## Decision: `NTH-` + random hex for generated codes

**Context:** Need codes that don’t look like the hand-written marketing ones (`WELCOME10`), don’t collide often, and don’t waste half the screen.

**Options Considered:**
- Option A: UUIDs
- Option B: `NTH-` + 8 hex chars from `randomBytes`
- Option C: Sequential numbers

**Choice:** Option B.

**Why:** UUIDs are fine technically but annoying to read. Sequential IDs feel like you’re leaking how busy the shop is. Prefix + hex is enough entropy for this toy scale; I loop a few times if there’s a collision, which basically never happens.

---

## Decision: Hybrid folders (`routes/`, `services/`, `modules/`, `store/`)

**Context:** Keep the repo greppable without pretending it’s a microservice.

**Options Considered:**
- Option A: Pure feature folders only
- Option B: `routes/` for HTTP glue, `services/` / `modules/` for stuff you can test without Fastify, `store/` for the bag of keys

**Choice:** Option B.

**Why:** Stops any single file from becoming the entire app. Downside is imports jump folders; I’ll take that over a 500-line route handler.

---

## Decision: Vitest + `inject()` instead of Jest + real ports

**Context:** Want unit tests for logic and a few real HTTP round-trips without “port already in use” drama on CI or locally.

**Options Considered:**
- Option A: Jest + supertest listening on a socket
- Option B: Vitest + Fastify `inject()` (no `listen()`)

**Choice:** Option B.

**Why:** Less config noise with ESM/TS. `inject()` is fast and I don’t fight for port 3000. Jest would’ve been fine; this combo just felt lighter for what the repo is.
