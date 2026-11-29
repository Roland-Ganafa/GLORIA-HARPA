# Gloria Harpa — gloriaharpa.store

Mobile-first perfume shop, admin dashboard and integrations, built from the *Gloria Harpa Website Design Book v1* (Mocha + Blush).

**Stack (kept from the existing repo):** Next.js 14 App Router · TypeScript · Tailwind · Prisma 5 · PostgreSQL · Turbo monorepo.
Auth is a small signed-cookie session (jose + bcrypt) with OWNER / MANAGER / STAFF roles (NextAuth was installed but unused, so it was removed).
The earlier scaffold (different brand look) is preserved in `legacy-scaffold/`.

## Run locally

```bash
npm install
npm run db:local          # starts a local Postgres on :5433 (embedded, no install) — keep it running
npm run db:deploy         # apply migrations   (db:migrate to create new ones)
npm run db:seed           # design-book reference content + owner account
npm run dev               # http://localhost:3000   admin: /admin
npm test                  # 76 unit + integration tests (spins up its own throwaway Postgres on :5434)
```

Local settings live in `apps/web/.env.development.local` (see `.env.example`). `scripts/prisma.mjs` refuses destructive commands against a non-local database.

## Deploy (e.g. Vercel + Neon)
0. Vercel project: Root Directory `apps/web`, preset Next.js, **no** overrides for build / output / install (the app's `npm run build` runs `prisma generate` first).
1. Set the env vars from `.env.example` (real `AUTH_SECRET`, `APP_URL=https://gloriaharpa.store`, Cloudinary, **no** `PAYMENT_PROVIDER=mock`).
2. `npm run db:deploy` against the production DB, then `npm run db:seed` with `SEED_DEMO_DATA=false`.
   ⚠️ The existing Neon database has the old scaffold schema; migrating replaces those tables. Back it up first.
3. `npm run build` needs the database reachable (catalogue pages are pre-rendered, revalidated every 60 s).
   Locally, `next build` reads `apps/web/.env.production.local` (git-ignored, holds the Neon URL) — **not** `.env.development.local` — so a local build reads production data. To build against the local DB instead: `DATABASE_URL=postgresql://postgres:postgres@localhost:5433/gloria_harpa npm run build`.
   Migrations need Neon's **direct** host (without `-pooler`); the app itself uses the pooled one.
   `db:seed` only falls back to `.env.development.local` when no `DATABASE_URL` is given, so a production seed never inherits demo stock or the dev admin password.

## What's where
- `apps/web/app/(store)` — home, quiz, shop, collections, product, gifts, bag, checkout, tracking, info pages, waitlist, resellers
- `apps/web/app/admin` — dashboard, orders (incl. WhatsApp order logging), products/costs/margins, stock, customers, resellers, waitlist, Yo Plug, settings
- `apps/web/lib` — business logic: `orders/` (stock-safe creation, lifecycle), `payments/` (provider interface + sandbox), `notifications/`, `yoplug/` (data contract + sync boundary), `quiz.ts`, `pricing.ts`, `analytics.ts`
- `packages/database/prisma` — schema + migrations (all money is integer UGX)

## Status of integrations
| Integration | State |
|---|---|
| WhatsApp click-to-chat (product, order, help, checkout fallback) | **Working.** Set the business number in Admin → Settings. |
| Payments (MoMo / Airtel / card) | **Provider interface + dev sandbox only.** No real gateway connected; online methods show "coming soon" in production. Cash on delivery + manual "mark as paid" work. |
| SMS / WhatsApp notifications | **Recorded, not sent** (status `NOT_CONFIGURED`). Staff can send the pre-filled update from each order. Needs a provider (e.g. Africa's Talking, WhatsApp Cloud API). |
| Yo Plug | **Integration-ready, not connected.** Public feed `/api/v1/catalog`, `?ref=yoplug` attribution, readiness checks. No API spec/credentials provided; nothing is ever reported as synced. |
| Image storage | Local disk in dev; Cloudinary signed upload in production (not tested against a real account). |

## Still to confirm (from the design book)
Final prices and bottle sizes · confirmed scent notes · real photos and spray videos · courier quotes · payment gateway account · business WhatsApp number and social handles · returns policy and founder story (pages are editable in Settings) · which scents match which quiz family (seeded as an assumption: Gold & Bloom = Floral, Royal = Sweet + Warm & spicy, Fresh = Fresh).
