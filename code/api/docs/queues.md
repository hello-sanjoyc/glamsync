# Queues

BullMQ queues (`src/queues/`) and their workers (`src/workers/`, run by the standalone `src/worker.ts` process) and recurring schedules (`src/schedulers/`, run by the standalone `src/scheduler.ts` process).

## Queue names and purpose

| Queue | Worker | Purpose |
| --- | --- | --- |
| `email` | `email.worker.ts` | Sends transactional/notification email via SMTP (Nodemailer) |
| `whatsapp` | `whatsapp.worker.ts` | Sends WhatsApp template messages via Meta Cloud API |
| `sms` | `sms.worker.ts` | Sends SMS (no concrete provider configured yet — see `docs/messaging.md`) |
| `appointment-reminders` | `reminder.worker.ts` | Fires 24h/2h booking reminders; also runs the periodic reconciliation job |
| `webhook-processing` | `webhook.worker.ts` | Reconciles a verified, persisted webhook event (currently Razorpay) |
| `outbox-dispatch` | `outbox.worker.ts` | Runs one outbox dispatch cycle per tick (see Transactional Outbox below) |
| `data-maintenance` | `maintenance.worker.ts` | Outbox recovery sweep, webhook/audit-log retention cleanup |
| `marketing-campaigns` | *(Phase 9)* | Not yet implemented |

## Retry and backoff policy

- **Email**: up to `QUEUE_EMAIL_ATTEMPTS` (default 5: 1 initial + 4 retries) with exponential backoff (`QUEUE_DEFAULT_BACKOFF_MS` base). A permanent SMTP failure (5xx response code) is classified in `smtp.provider.ts` and the job handler returns without rethrowing, so BullMQ does not retry a failure that cannot succeed on retry.
- **WhatsApp/SMS**: 3 attempts, exponential backoff. Non-retryable provider errors (4xx other than 429) are not rethrown.
- **Webhook processing**: 5 attempts, deterministic `jobId` (`webhook:<provider>:<webhookEventId>`) so re-enqueuing the same event is a no-op.
- **Outbox events**: handled by the dispatcher itself (`src/modules/outbox/outbox-dispatcher.ts`), not BullMQ's job-level retry — up to 8 attempts with doubling backoff (30s, 60s, 120s, ...), then marked `dead` and logged for manual inspection rather than retried forever.

## Concurrency

`QUEUE_WORKER_CONCURRENCY` (default 5) applies to the email/WhatsApp/SMS/reminder workers. The outbox and maintenance workers run with concurrency 1, since each tick already claims and processes a batch internally (see below) — concurrent ticks would only contend on the same locked rows.

## Transactional outbox

Business-table writes that should trigger a notification insert an `outbox_events` row inside the **same database transaction** as the business-table change (e.g. `AppointmentsService.create()` inserting both the appointment and an `appointment.created` outbox event). This guarantees the event only exists if the business change itself committed.

A separate dispatch cycle (`runOutboxDispatchCycle` in `outbox-dispatcher.ts`) then:

1. Claims a batch of `pending`, due events using `SELECT ... FOR UPDATE SKIP LOCKED` (via Drizzle's `.for('update', { skipLocked: true })` — not raw SQL, so result rows map back to camelCase correctly).
2. Translates each event into the appropriate queue job(s) (e.g. an email send).
3. Marks the event `processed`, or on failure increments `attempts` and reschedules with backoff, or marks it `dead` after exhausting retries.

This is triggered by a 10-second recurring BullMQ Job Scheduler tick (`outbox.scheduler.ts`) as the primary path, with a maintenance job (`outbox-recovery`, every 2 minutes) reclaiming any event stuck in `processing` (a worker crash mid-dispatch) back to `pending`.

**Delivery guarantee**: at-least-once, with idempotent consumers — never exactly-once. A crash between "dispatch succeeded" and "marked processed" results in the event being retried; downstream consumers (e.g. the email queue) use deterministic job IDs where duplication would be observable.

## Dead-letter / failed-job handling

- Outbox events that exhaust `MAX_OUTBOX_ATTEMPTS` (8) are marked `dead` with `lastError` set, left in the table for manual inspection — not deleted.
- BullMQ's own failed jobs (visible via `worker.on('failed', ...)`, logged with `event: "queue.job.failed"`) are retained per each queue's `removeOnFail` policy (`src/config/queue.ts`) rather than removed immediately, so they remain inspectable.

## Scheduler

A single standalone process (`src/scheduler.ts`) registers all recurring jobs via `Queue.upsertJobScheduler(...)` at startup. Running this in exactly one process (not inside every API/worker instance) avoids duplicate cron-like registration; `upsertJobScheduler` is itself idempotent (safe to call again with the same ID), so a scheduler restart does not create duplicate schedules.

Registered schedules:

- `outbox-dispatch-tick` — every 10s (`outbox.scheduler.ts`)
- `outbox-recovery` — every 2 minutes (`maintenance.scheduler.ts`)
- `webhook-retention-cleanup` — daily at 03:00 (`maintenance.scheduler.ts`)
- `audit-log-retention-cleanup` — daily at 03:30 (`maintenance.scheduler.ts`)
- `reminder-reconciliation` — every 5 minutes (`appointment-reminders.scheduler.ts`)

Subscription maintenance scheduling is added in Phase 10.
