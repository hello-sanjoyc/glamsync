# Operations

## Logging

- Pino structured JSON logs in all environments; `LOG_PRETTY=true` enables human-readable output for local development via `pino-pretty`.
- `LOG_LEVEL` controls verbosity (`fatal`|`error`|`warn`|`info`|`debug`|`trace`).
- `LOG_REDACT=true` (default) redacts sensitive fields — see `docs/security.md`.
- Every HTTP request gets an `x-request-id` (generated if not supplied by the caller) that is attached to all log lines for that request and echoed back in the response header.
- Ship logs to a collector by piping process stdout (JSON lines) to your log shipper of choice (e.g. Vector, Fluent Bit, a managed platform's agent). No file-based log rotation is used; rely on your process manager/container runtime's log driver.

## Health checks

- `GET /health/live` — process liveness only, never depends on database/Redis.
- `GET /health/ready` — verifies PostgreSQL and Redis connectivity with a bounded 1.5s timeout each; returns 503 if either is down.
- `GET /health/dependencies` — reports per-dependency connectivity status for diagnostics.

## Worker health

Since BullMQ workers do not expose an HTTP port, `scripts/worker-health.ts` (`pnpm worker:health`) performs the same dependency checks and exits 0/1 for use as a process-manager health probe.

## Correlation IDs across async work

`outbox_events.correlation_id` captures the originating HTTP request's `requestId` (via `AsyncLocalStorage` — `src/common/logging/request-context.ts`) at the point an outbox event is written. The outbox dispatcher and downstream queue jobs (currently email) carry it forward and log it on every line, so a bug reported against one HTTP request can be traced through to its asynchronous side effects (confirmation emails, reminders, etc.) in the worker's logs. WhatsApp/SMS job data does not yet carry `correlationId` — only email, since it's the only live-tested delivery path.

## Known gaps (Phase 11 audit)

- **No `/metrics` endpoint.** The master spec marks Prometheus-style metrics as optional; none is implemented. Queue depth (`waiting`/`active`/`failed` counts per BullMQ queue), outbox lag, and webhook processing delay are not exposed anywhere — the only current observability is structured logs (`event: "queue.job.failed"`, `"outbox.dispatch.dead"`, etc.) that must be aggregated by a log platform.
- **No queue-monitoring or system-analytics endpoint.** The master spec's "Platform operations" module (queue monitoring, integration configuration, system analytics, administrative operations) was not built — it falls under the Phase 10 `platform-admin` scope, which was explicitly skipped.
- **PM2 is not installed in this development environment**, so `ecosystem.config.cjs` was validated for syntax only (`node -e "require('./ecosystem.config.cjs')"`), not exercised with real process management (restart-on-crash, `kill_timeout` honoring graceful shutdown, etc.).
- **SMTP delivery is unverified in this environment.** The configured Brevo relay (`smtp-relay.brevo.com:587`, `SMTP_SECURE=false`) returns a TLS handshake error (`SSL routines:ssl3_get_record:wrong version number`) when the worker attempts to send. The failure is correctly classified as retryable and logged (`src/providers/email/smtp.provider.ts`'s error classification worked as designed), but no real email has been confirmed delivered. This may be an environment/network issue (e.g. an intercepting proxy) rather than a code defect — worth a direct `openssl s_client -starttls smtp -connect smtp-relay.brevo.com:587` check outside this harness.
