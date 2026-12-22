# Architecture

## Processes

GlamSync's backend runs as three independent Node.js processes, each with its own entry point:

- **API** (`src/server.ts`) — Fastify HTTP server handling all REST traffic.
- **Worker** (`src/worker.ts`) — BullMQ queue consumers (email, WhatsApp, SMS, reminders, marketing, webhooks, outbox dispatch).
- **Scheduler** (`src/scheduler.ts`) — a single process registering BullMQ Job Schedulers for recurring maintenance tasks (reminder reconciliation, subscription cycle checks, cleanup jobs).

Running the scheduler as a single dedicated process (rather than inside every API instance) avoids duplicate cron registration when the API is horizontally scaled.

## Layering

Each feature module under `src/modules/<name>/` follows:

- `*.routes.ts` — route registration and schema wiring only.
- `*.controller.ts` — HTTP-level concerns: parsing request context, calling the service, shaping the response.
- `*.service.ts` — business logic, transactions, orchestration.
- `*.repository.ts` — Drizzle query construction, isolated from HTTP concerns.
- `*.schema.ts` — Zod request/response schemas.
- `*.types.ts` — module-local TypeScript types.
- `*.policy.ts` — authorization rules specific to the module.

Trivial pass-through layers are omitted where they would add no value.

## Multi-tenancy

Every tenant-owned table carries a `business_id` column. All repository queries filter by `business_id`, and the `tenant-context` middleware resolves and verifies the caller's business membership before any business-scoped route executes. See `docs/security.md`.

## Data flow for mutating operations

Multi-table business operations (e.g. creating an appointment) run inside a single PostgreSQL transaction: validate → compute pricing server-side → insert appointment + items + staff assignments + status history → insert an outbox event → commit. A separate outbox dispatcher later turns outbox events into BullMQ jobs. See `docs/queues.md` and `docs/messaging.md`.
