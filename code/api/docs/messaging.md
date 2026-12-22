# Messaging

## Current scope (Phase 6/7)

The **sending** side of email and WhatsApp exists now, used for booking confirmations, reminders, cancellations, reschedules and payment receipts (see `docs/queues.md` for the queue/worker wiring). Inbound message handling, conversations, consent/opt-out enforcement, and message templates management are implemented in **Phase 8/9** — this document is extended then.

### Email (`src/providers/email/`)

- `smtp.provider.ts` — Nodemailer over SMTP, pooled connections, 10s connect / 15s socket timeout. Classifies failures as retryable (SMTP 4xx, connection errors) vs. permanent (SMTP 5xx) — see `isRetryableSmtpError`.
- `templates/render.ts` — pure template rendering, kept separate from queue processing. All user-supplied values are HTML-escaped. Templates: `welcome`, `verify_email`, `forgot_password`, `booking_confirmation`, `booking_reminder`, `booking_cancellation`, `booking_reschedule`, `payment_receipt`, `invoice`, `campaign_promotion` (with unsubscribe link support), `subscription_expiry`, `subscription_renewed`.
- Disabled cleanly (not simulated) when `SMTP_HOST`/`SMTP_USER`/`SMTP_PASS` are not all set — `integrationsEnabled.email` in `src/config/env.ts`.

### WhatsApp (`src/providers/whatsapp/`)

- `meta-cloud.provider.ts` — sends approved template messages via the Meta Graph API (`META_GRAPH_API_VERSION`, `META_PHONE_NUMBER_ID`, `META_ACCESS_TOKEN`). Classifies 5xx/429 as retryable.
- Disabled cleanly when `META_ACCESS_TOKEN`/`META_PHONE_NUMBER_ID`/`META_APP_SECRET` are not all set.
- Inbound webhook handling, delivery-status webhooks, conversation windows, and opt-out processing are implemented in Phase 8.

### SMS (`src/providers/sms/`)

- `sms.provider.ts` defines the provider interface only; `UnconfiguredSmsProvider` is the current implementation (fails cleanly, never fakes success). A real provider (e.g. Twilio, MSG91) is wired behind this same interface in Phase 8.

### Delivery status tracking

`outbound_messages.status` follows a strict forward-only lifecycle: `queued → processing → sent → delivered → read`, or a terminal `failed`/`cancelled` from any state. `isForwardDeliveryTransition()` (`src/modules/messaging/delivery-status-order.ts`) enforces this — a duplicate or out-of-order provider delivery webhook can never downgrade a message's recorded status. Covered by unit tests in `src/tests/unit/delivery-status-order.test.ts`.

## Implemented in later phases

Inbound message webhooks (WhatsApp), conversations, message template management, campaign sending, communication consent/opt-out enforcement, and SMS provider wiring are implemented in Phase 8/9.
