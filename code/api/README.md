# GlamSync API

Multi-tenant SaaS REST API backend for GlamSync, a beauty business management platform. Built with Fastify, TypeScript, PostgreSQL (Drizzle ORM), Redis and BullMQ.

This README currently documents **Phase 1–7, plus a Phase 11 production-readiness audit** (foundation, database schema, authentication/tenancy, the booking engine, payments, and the transactional outbox/queue/scheduler infrastructure). Phase 8/9/10 (WhatsApp/SMS conversations, marketing, subscriptions, analytics) are intentionally **not implemented** — skipped per instruction — and are tracked in `docs/prompt-api-05.md` for future work.

## Status

- [x] Phase 1 — Fastify bootstrap, config, logging, PostgreSQL, Redis, Drizzle, health endpoints, seed scaffold.
- [x] Phase 2 — Full normalized database schema (58 tables) and generated SQL migrations.
- [x] Phase 3 — Auth (register/login/refresh/logout/sessions/password reset/email verification), rotating hashed refresh tokens with reuse detection, business onboarding, multi-business membership, tenant-context + permission middleware, cross-tenant isolation tests.
- [x] Phase 4/5 — Staff (schedules/breaks/time off), clients, services, packages, availability computation, calendar (day/week/month + blocked slots), the appointment booking engine with server-side pricing snapshots and database-enforced double-booking prevention, and the public booking API with signed management tokens. Verified with true-concurrency and cross-tenant isolation tests.
- [x] Phase 6/7 — Manual payments, Razorpay payment orders + verified webhook reconciliation, refunds, invoices with balance tracking; the transactional outbox pattern; BullMQ queues and workers (email, WhatsApp send, SMS, appointment reminders, webhook processing, outbox dispatch, data maintenance) with the required 5-attempt email retry policy; a standalone scheduler process registering recurring outbox-dispatch, reminder-reconciliation, and retention-cleanup jobs. Verified with webhook signature/dedup tests and concurrent-dispatcher tests.
- [ ] Phase 8/9/10 — **Skipped.** WhatsApp/SMS webhook+conversation handling, marketing, subscriptions, analytics. Not implemented.
- [x] Phase 11 — Production-readiness audit of Phases 1–7. Fixed: rate limiting returning 500 instead of 429 (a bug affecting every rate-limited request on the API), a login-timing account-enumeration side channel, three missing per-route rate limits, and a broken `scripts/migrate.ts`. Added: HTTP→outbox→queue→worker correlation IDs, and new tests for rate limiting, idempotency, and payment/refund concurrency. See `docs/security.md` for full details and `docs/operations.md` for known gaps (no `/metrics` endpoint, no queue-observability endpoint, PM2 unexercised, SMTP delivery unverified in this environment).

## Tech stack

Node.js 22 (ESM, strict TypeScript), Fastify 5, PostgreSQL + Drizzle ORM/Kit, `pg` connection pooling, Redis (`ioredis`), BullMQ, Zod, `@fastify/jwt`, Argon2id, Pino, Nodemailer, AWS SDK v3 (S3-compatible storage), Vitest, ESLint/Prettier, PNPM.

**Note:** this project intentionally does not use Docker. Run PostgreSQL and Redis as local or managed services (see Setup below).

### Why `date-fns` / `date-fns-tz`

Added beyond the originally specified stack to correctly handle IANA timezone conversions (business timezone ↔ UTC) and DST transitions for booking date/time inputs, without relying on native `Date` string-parsing assumptions (explicitly disallowed by the spec).

### Why `node-gyp` (dev dependency, pinned to 12.4.0)

`argon2` requires a native build on this platform/Node combination (no matching prebuilt binary was fetched automatically). `node-gyp@13.x` currently fails on this toolchain (an internal `undici` incompatibility); `12.4.0` builds successfully and is pinned as a devDependency so the build works without a global install.

## Prerequisites

- Node.js 22+
- pnpm 12+
- A reachable PostgreSQL database (local install or managed, e.g. Supabase)
- A reachable Redis instance (`brew install redis && brew services start redis` locally, or managed)

## Setup

```bash
cp .env.example .env
# edit .env: set the DB_* and REDIS_* fields (host/port/user/password), and generate strong JWT secrets, e.g.:
#   node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
# Quote any secret value containing # or other shell/dotenv-special characters.

pnpm install
pnpm db:generate   # only needed after schema changes; migrations are already generated
pnpm db:migrate
pnpm db:seed
```

## Running

```bash
pnpm dev            # API + worker + scheduler concurrently, with watch mode
pnpm dev:api         # API only
pnpm dev:worker      # Worker only
pnpm dev:scheduler   # Scheduler only

pnpm build
pnpm start           # built API
pnpm start:worker
pnpm start:scheduler
```

API listens on `http://127.0.0.1:4003` by default (`PORT`/`HOST` in `.env`). Swagger UI is served at `/docs`.

## Verifying the install

```bash
curl http://127.0.0.1:4003/health/live
curl http://127.0.0.1:4003/health/ready
curl http://127.0.0.1:4003/api/v1/app/bootstrap
```

## Authentication and multi-tenancy

Register a user with a business in one call, then use the returned `accessToken` on subsequent requests. Business-scoped routes (e.g. `/onboarding/*`) additionally require an `x-business-id` header, which is verified against the caller's active membership on every request — a client-supplied business ID is never trusted without that check.

```bash
curl -X POST http://127.0.0.1:4003/api/v1/auth/register -H "Content-Type: application/json" -d '{
  "fullName": "Jane Doe",
  "email": "jane@example.com",
  "password": "SuperSecret123",
  "business": { "name": "Jane'"'"'s Studio" }
}'

curl http://127.0.0.1:4003/api/v1/me/businesses -H "Authorization: Bearer <accessToken>"

curl http://127.0.0.1:4003/api/v1/onboarding/status \
  -H "Authorization: Bearer <accessToken>" \
  -H "x-business-id: <businessId>"
```

Refresh tokens rotate on every use and are stored server-side only as a SHA-256 hash; reusing an already-rotated or revoked refresh token revokes its entire token family (see `src/modules/auth/auth.service.ts`).

## Scripts

| Script | Purpose |
| --- | --- |
| `pnpm dev` / `dev:api` / `dev:worker` / `dev:scheduler` | Watch-mode development for each process |
| `pnpm build` | Compile TypeScript to `dist/` |
| `pnpm start` / `start:worker` / `start:scheduler` | Run compiled processes |
| `pnpm db:generate` | Generate SQL migration from schema changes |
| `pnpm db:migrate` | Apply pending migrations |
| `pnpm db:studio` | Open Drizzle Studio |
| `pnpm db:seed` | Insert deterministic seed data (system roles/permissions/plans) |
| `pnpm lint` / `lint:fix` | ESLint |
| `pnpm typecheck` | TypeScript project-wide type checking (includes `scripts/` and `drizzle.config.ts`) |
| `pnpm test` / `test:unit` / `test:integration` / `test:security` | Vitest |
| `pnpm worker:health` | One-shot dependency health probe for process managers |

## Documentation

- [`docs/architecture.md`](docs/architecture.md) — process model, module layering, multi-tenancy
- [`docs/database.md`](docs/database.md) — schema conventions, migrations
- [`docs/api-contract.md`](docs/api-contract.md) — response envelope, status codes
- [`docs/security.md`](docs/security.md) — what's implemented and where
- [`docs/operations.md`](docs/operations.md) — logging, health checks
- [`docs/deployment.md`](docs/deployment.md) — PM2-based deployment (no Docker)
- [`docs/queues.md`](docs/queues.md), [`docs/messaging.md`](docs/messaging.md) — placeholders, filled in Phase 7/8

## Troubleshooting

- **"Invalid environment configuration" on startup**: a required env var is missing or fails validation (e.g. JWT secret under 32 characters). The exact field and reason are printed. If a secret contains `#`, `'`, or other special characters, wrap it in double quotes in `.env`.
- **`ERR_PNPM_IGNORED_BUILDS` during install**: approve native build scripts. If `pnpm approve-builds` fails for lack of a TTY, set `allowBuilds: { argon2: true, esbuild: true, msgpackr-extract: true }` in `pnpm-workspace.yaml`.
- **`/health/ready` returns 503**: check that the `DB_*` and `REDIS_*` fields point to reachable instances (the API builds the connection URLs internally from these parts — see `src/config/env.ts`); see `/health/dependencies` for which one is failing.
