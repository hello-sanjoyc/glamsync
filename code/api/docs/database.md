# Database

PostgreSQL via Drizzle ORM. Schema source of truth lives in `src/db/schema/*.ts`; migrations are generated SQL files in `src/db/migrations/`.

## Conventions

- UUID primary keys (`defaultRandom()`).
- All timestamps use `timestamptz` and are stored in UTC.
- Business timezones are stored as IANA identifiers (`businesses.timezone`), never UTC offsets.
- Monetary values are stored as integer minor units (`*_minor` columns, e.g. paise). Never use floating point for money — see `src/common/money/money.ts`.
- Soft deletion (`deleted_at`) is used for `services` and `clients`; most other tables use hard deletion with `onDelete: 'cascade'`/`'restrict'` chosen per relationship.
- Every tenant-owned table has a `business_id` foreign key and a supporting index.

## Generating and applying migrations

```bash
pnpm db:generate   # generates SQL from schema changes
pnpm db:migrate    # applies pending migrations
pnpm db:studio     # opens Drizzle Studio
pnpm db:seed       # inserts deterministic seed data (system roles/permissions/plans; demo data added in later phases)
```

## Key tables (Phase 1/2 scope)

See `docs/prompt-api-master.md` for the full table-by-table specification. Notable constraints implemented so far:

- `users.email` has a case-insensitive unique index.
- `businesses.slug` is globally unique.
- `business_memberships` has a unique `(business_id, user_id)` constraint.
- `payments` has a unique `(provider, provider_payment_id)` partial index (only when `provider_payment_id is not null`).
- `webhook_events` has a unique `(provider, provider_event_id)` constraint for idempotent webhook processing.
- `reviews.rating` has a `CHECK (rating between 1 and 5)` constraint.

## Double-booking prevention (Phase 5)

`appointment_staff_assignments` has a GiST exclusion constraint (migration `0003_appointment_overlap_exclusion.sql`, requiring the `btree_gist` extension):

```sql
EXCLUDE USING gist (
  staff_id WITH =,
  tstzrange(start_at, end_at, '[)') WITH &&
) WHERE (cancelled_at IS NULL)
```

This is the authoritative guarantee against double-booking a staff member — it holds even under genuine concurrent write transactions, which application-level checks alone cannot guarantee. `AppointmentsService.create()` (`src/modules/appointments/appointments.service.ts`) catches the resulting `23P01` Postgres error and maps it to a `409 APPOINTMENT_SLOT_UNAVAILABLE` response. Cancelling an appointment sets `cancelled_at` on its assignments so the slot becomes bookable again. Verified by a true-concurrency integration test (two simultaneous HTTP requests for the same slot) in `src/tests/integration/appointments.test.ts`.

Appointment and invoice line items snapshot `name`, `duration_minutes`, and `unit_price_minor`/`line_total_minor` at booking time (`appointment_items`) — prices are always resolved server-side from the current `services`/`packages` record and then frozen; a later price change on the service never retroactively changes an existing booking's total.

## Prefer the query builder over `db.execute(sql\`...\`)` for row-returning queries

`db.execute()` returns the raw driver result and does **not** run it through Drizzle's column-name mapping — a snake_case column like `business_id` comes back as `business_id`, not `businessId`, silently producing `undefined` wherever calling code expects the camelCase property. This caused a real bug in the outbox dispatcher's `SELECT ... FOR UPDATE SKIP LOCKED` claim query (originally written as raw SQL): claimed rows had `businessId === undefined`, so every claimed event failed with a "business not found" error that masked the actual cause. The fix was to express the same locking read using the query builder (`.for('update', { skipLocked: true })`, supported natively since Drizzle 0.43+) instead of raw SQL — see `OutboxRepository.claimBatch()`. Reach for `sql\`...\`` only for expressions inside a `.where()`/`.set()` (e.g. `sql\`${col} + 1\``), not for whole `SELECT`/`UPDATE ... RETURNING` statements whose results you read as typed rows.
