# MASTER PROMPT — GLAMSYNC PRODUCTION BACKEND

## ROLE

Act as a Principal Backend Architect, Senior Node.js Engineer, PostgreSQL Database Architect, Security Engineer, and DevOps Engineer.

Build a complete, production-grade, modular, multi-tenant SaaS REST API backend for **GlamSync**, a beauty business management platform.

The backend must support the existing GlamSync mobile application for makeup artists, beauty studios, salons, freelancers, and beauty business owners.

**IMPORTANT: Generate actual running source code, not pseudocode, architecture suggestions, or incomplete scaffolding.**

Project root: `./`

Backend application directory: `./api/`

All application source code, configuration, migrations, tests, deployment definitions, and documentation must be generated inside `api/`.

Do not overwrite or modify the existing frontend application.

## 1. TECHNOLOGY STACK

Use:

- Node.js — current Active LTS
- TypeScript — strict mode
- Fastify — compatible stable release
- PostgreSQL
- Drizzle ORM and Drizzle Kit
- node-postgres (`pg`) connection pooling
- Redis using `ioredis`
- BullMQ
- Zod
- JWT using `@fastify/jwt`
- Argon2id for password hashing
- Pino structured logger
- Pino Pretty for local development
- Nodemailer
- AWS SDK v3 for S3-compatible file storage
- Fastify Helmet
- Fastify CORS
- Fastify Rate Limit
- Fastify Multipart
- Fastify Swagger and Swagger UI
- Vitest for tests
- ESLint and Prettier
- Docker and Docker Compose
- PNPM package manager

Additional dependencies are permitted when needed, but justify them in the README.

Before installing packages, verify compatible stable versions using available package documentation. Do not blindly install incompatible major versions.

Use ES modules and strict TypeScript.

## 2. CRITICAL IMPLEMENTATION RULES

1. This is a real multi-tenant application, not a single-business application.
2. Every tenant-owned database record must be properly scoped by `business_id`.
3. All business APIs require authentication and membership authorization.
4. Never trust a business ID provided by the client without verifying access.
5. A user may belong to multiple businesses.
6. A business can have multiple staff members.
7. Customers may book appointments without registering as platform users.
8. Use database transactions for all multi-table business operations.
9. Store timestamps in UTC using PostgreSQL timestamptz.
10. Store business timezones using IANA timezone identifiers.
11. Store monetary values in integer minor units or exact NUMERIC values; never JavaScript floating-point monetary arithmetic.
12. Never use JavaScript Date string parsing assumptions for date-only booking inputs.
13. Use immutable historical pricing snapshots on bookings and invoices.
14. Do not use Redis as the source of truth for financial transactions.
15. All background processing must be idempotent.
16. All incoming provider webhooks must be authenticated and idempotent.
17. Never log secrets, tokens, passwords, private notes, or unredacted client information.
18. All REST APIs must have validation, authorization, pagination where relevant, and documented error responses.
19. Use database constraints, foreign keys, indexes, and unique constraints, not only application validation.
20. No TODO methods, mock production integrations, empty controllers, or fake success responses.
21. Optional integrations with missing credentials must be disabled cleanly rather than simulated as successful.
22. Ensure the source code compiles, tests pass, and critical flows work.

## 3. APPLICATION MODULES

Implement the following modules.

**Identity and platform**

- Authentication
- Users
- Business registration and onboarding
- Business profiles
- Business memberships
- Staff
- Roles and permissions
- Sessions and devices
- Subscription plans
- Subscription lifecycle
- Subscription usage tracking
- Audit logs

**Beauty business operations**

- Dashboard
- Appointments
- Calendar
- Availability
- Staff schedules
- Time off and holidays
- Clients
- Services
- Service categories
- Packages
- Portfolio images
- Payments
- Invoices
- Refunds
- Marketing campaigns
- Coupons
- Reviews
- Notifications
- Business settings

**Public booking**

- Business booking page
- Public service catalog
- Public packages
- Available appointment slots
- Customer booking
- Booking confirmation
- Customer cancellation and rescheduling

**Communication**

- Email
- WhatsApp
- SMS provider abstraction
- Message templates
- Message delivery tracking
- Incoming messages
- Conversations
- Automated appointment reminders
- Campaign scheduling
- Webhook handling
- Communication preferences
- Opt-in and opt-out management

**Platform operations**

- Queue monitoring
- Integration configuration
- Health and readiness checks
- Security events
- System analytics
- Administrative operations

All modules must follow consistent architectural conventions.

## 4. REQUIRED PROJECT STRUCTURE

Create:

api/
src/
app.ts
server.ts
worker.ts
scheduler.ts

    config/
      env.ts
      constants.ts
      logger.ts
      database.ts
      redis.ts
      queue.ts
      cors.ts
      swagger.ts

    db/
      index.ts
      client.ts
      schema/
        index.ts
        users.ts
        auth-sessions.ts
        businesses.ts
        memberships.ts
        staff.ts
        roles.ts
        clients.ts
        services.ts
        packages.ts
        availability.ts
        appointments.ts
        payments.ts
        invoices.ts
        marketing.ts
        coupons.ts
        reviews.ts
        notifications.ts
        messages.ts
        subscriptions.ts
        integrations.ts
        outbox.ts
        audit-logs.ts
        webhook-events.ts
        idempotency-keys.ts
      migrations/
      seed.ts

    plugins/
      authentication.plugin.ts
      authorization.plugin.ts
      request-context.plugin.ts
      security.plugin.ts
      rate-limit.plugin.ts
      swagger.plugin.ts
      error-handler.plugin.ts

    modules/
      auth/
      users/
      onboarding/
      businesses/
      memberships/
      staff/
      dashboard/
      appointments/
      calendar/
      availability/
      clients/
      services/
      packages/
      payments/
      invoices/
      marketing/
      coupons/
      reviews/
      notifications/
      settings/
      subscriptions/
      public-booking/
      messaging/
      integrations/
      webhooks/
      platform-admin/

    providers/
      email/
        smtp.provider.ts
        templates/
      whatsapp/
        whatsapp.provider.ts
        meta-cloud.provider.ts
      sms/
        sms.provider.ts
      payments/
        payment.provider.ts
        razorpay.provider.ts
        stripe.provider.ts
      storage/
        storage.provider.ts
        s3.provider.ts

    queues/
      queue-names.ts
      queue-client.ts
      email.queue.ts
      whatsapp.queue.ts
      sms.queue.ts
      appointment.queue.ts
      reminder.queue.ts
      marketing.queue.ts
      webhook.queue.ts
      outbox.queue.ts

    workers/
      email.worker.ts
      whatsapp.worker.ts
      sms.worker.ts
      reminder.worker.ts
      marketing.worker.ts
      webhook.worker.ts
      outbox.worker.ts
      registry.ts

    schedulers/
      scheduler-registry.ts
      appointment-reminders.scheduler.ts
      campaign.scheduler.ts
      subscription.scheduler.ts
      maintenance.scheduler.ts

    middlewares/
      authenticate.ts
      authorize.ts
      tenant-context.ts
      idempotency.ts

    common/
      errors/
      types/
      schemas/
      utils/
      pagination/
      security/
      logging/
      dates/
      money/
      responses/

    tests/
      unit/
      integration/
      security/
      fixtures/
      helpers/

scripts/
migrate.ts
seed.ts
worker-health.ts

docker/
docs/
architecture.md
database.md
api-contract.md
deployment.md
queues.md
messaging.md
security.md
operations.md

drizzle.config.ts
tsconfig.json
eslint.config.js
package.json
pnpm-lock.yaml
Dockerfile
docker-compose.yml
ecosystem.config.cjs
.env.example
.gitignore
README.md

Each feature directory should contain, where appropriate:

- `*.routes.ts`
- `*.controller.ts`
- `*.service.ts`
- `*.repository.ts`
- `*.schema.ts`
- `*.types.ts`
- `*.policy.ts`

Do not create meaningless layers that simply forward calls. Keep the separation useful.

## 5. DATABASE DESIGN

Create normalized PostgreSQL schemas with Drizzle ORM.

Use UUID primary keys, foreign keys, timestamps, constraints, indexes, and soft deletion where appropriate.

Define relationships and ensure tenant boundaries are enforced on all database queries.

### Identity tables

**users**

- id
- full_name
- email
- phone
- password_hash
- avatar_url
- email_verified_at
- phone_verified_at
- status
- last_login_at
- created_at
- updated_at

Use normalized email uniqueness.

**auth_sessions**

- id
- user_id
- refresh_token_hash
- token_family_id
- device_name
- ip_address
- user_agent
- expires_at
- revoked_at
- created_at

**businesses**

- id
- owner_user_id
- name
- slug
- business_type
- email
- phone
- logo_url
- cover_image_url
- description
- address
- city
- state
- country
- postal_code
- timezone
- currency
- tax_registration_number
- status
- onboarding_completed_at
- created_at
- updated_at

**business_memberships**

- id
- business_id
- user_id
- role_id
- membership_status
- invited_at
- accepted_at
- created_at

Apply unique membership constraints.

**roles**

- id
- business_id nullable for system roles
- code
- name
- description
- created_at

**permissions**

- id
- code
- name
- module

**role_permissions**

- role_id
- permission_id

### Staff tables

**staff**

- id
- business_id
- user_id nullable
- display_name
- email
- phone
- designation
- avatar_url
- bio
- is_bookable
- status
- created_at
- updated_at

**staff_services**

- business_id
- staff_id
- service_id

**staff_working_hours**

- id
- business_id
- staff_id
- weekday
- start_local_time
- end_local_time
- effective_from
- effective_until

**staff_breaks**

- id
- business_id
- staff_id
- weekday
- start_local_time
- end_local_time

**staff_time_off**

- id
- business_id
- staff_id
- starts_at
- ends_at
- reason
- status

### Clients

**clients**

- id
- business_id
- full_name
- email
- normalized_phone
- country_code
- date_of_birth
- anniversary_date
- gender nullable
- preferred_contact_channel
- marketing_consent_status
- marketing_consent_at
- notes
- preferences
- allergies
- tags
- status
- created_at
- updated_at
- deleted_at

Treat allergies, notes, and preferences as sensitive customer data. Restrict access and do not expose them through public APIs.

Use derived queries or carefully maintained aggregates for total bookings, lifetime spend, and last visit.

### Services

**service_categories**

- id
- business_id
- name
- sort_order
- status

**services**

- id
- business_id
- category_id
- name
- slug
- description
- duration_minutes
- buffer_before_minutes
- buffer_after_minutes
- price_minor
- sale_price_minor
- image_url
- is_active
- is_featured
- online_bookable
- created_at
- updated_at
- deleted_at

### Packages

**packages**

- id
- business_id
- name
- slug
- description
- price_minor
- sale_price_minor
- validity_days
- image_url
- is_active
- created_at
- updated_at

**package_items**

- id
- business_id
- package_id
- service_id
- quantity
- sort_order

### Appointments

**appointments**

- id
- business_id
- appointment_number
- client_id
- start_at
- end_at
- business_timezone
- status
- source
- currency
- subtotal_minor
- discount_minor
- tax_minor
- total_minor
- payment_status
- customer_notes
- internal_notes
- cancellation_reason
- cancelled_at
- completed_at
- created_by
- created_at
- updated_at
- version

Statuses:

- pending
- confirmed
- checked_in
- in_progress
- completed
- cancelled
- no_show

**appointment_items**

- id
- business_id
- appointment_id
- service_id nullable
- package_id nullable
- name_snapshot
- duration_minutes
- quantity
- unit_price_minor
- line_total_minor

**appointment_staff_assignments**

- id
- business_id
- appointment_id
- appointment_item_id nullable
- staff_id
- start_at
- end_at

**appointment_status_history**

- id
- business_id
- appointment_id
- old_status
- new_status
- actor_user_id
- reason
- created_at

### Payments and invoices

**payment_orders**

- id
- business_id
- appointment_id nullable
- provider
- provider_order_id
- amount_minor
- currency
- status
- created_at

**payments**

- id
- business_id
- appointment_id nullable
- payment_order_id nullable
- client_id
- provider
- provider_payment_id
- amount_minor
- currency
- method
- status
- reference_number
- captured_at
- created_at
- updated_at

**refunds**

- id
- business_id
- payment_id
- amount_minor
- provider_refund_id
- status
- reason
- created_at
- updated_at

**invoices**

- id
- business_id
- appointment_id nullable
- client_id
- invoice_number
- currency
- subtotal_minor
- discount_minor
- tax_minor
- total_minor
- paid_minor
- balance_minor
- status
- issued_at
- due_at
- created_at

**invoice_items**

- id
- invoice_id
- description
- quantity
- unit_price_minor
- tax_minor
- total_minor

### Marketing and messaging

Create:

- marketing_campaigns
- campaign_recipients
- coupons
- coupon_redemptions
- message_templates
- outbound_messages
- inbound_messages
- message_delivery_events
- conversations
- conversation_messages
- communication_consents
- notification_preferences
- notifications
- webhook_events
- outbox_events

Ensure messages track:

- business ID
- channel
- provider
- recipient
- template
- template variables
- campaign/appointment references
- scheduled time
- sent time
- provider message ID
- delivery status
- retry count
- failure code
- failure reason
- created and updated timestamps

Support:

- queued
- processing
- sent
- delivered
- read
- failed
- cancelled

Status transitions must be monotonic where applicable. Out-of-order provider events must not incorrectly downgrade message state.

### Reviews

Create reviews with:

- business
- client
- appointment
- rating
- comment
- business reply
- moderation status
- created_at
- replied_at

Validate rating between 1 and 5.

### Subscriptions

Create:

- plans
- plan_limits
- business_subscriptions
- subscription_cycles
- usage_counters
- usage_events
- subscription_invoices

Plan limits should support:

- bookings per cycle
- number of staff members
- number of clients
- email messages
- WhatsApp messages
- campaign sends
- file storage
- analytics access

Usage tracking must remain correct when a subscription renews early, changes plans, or expires.

Do not infer usage cycles solely from a mutable subscription end date.

Use explicit subscription cycle records and enforce usage limits transactionally.

### Operations

Create:

- idempotency_keys
- audit_logs
- security_events
- integration_credentials or references to externally managed secrets
- webhook_events
- outbox_events

Store provider secrets encrypted or in a secret manager; do not store plaintext credentials.

### Constraints

- Use tenant-aware composite constraints where necessary.
- Prevent cross-tenant foreign key references.
- Add partial indexes for active, non-deleted entities.
- Add indexes for appointment date ranges and business ID.
- Add indexes for client lookup and normalized phone.
- Add unique provider webhook event identifiers.
- Add unique provider payment identifiers.
- Add unique campaign recipient/message idempotency identifiers.
- Add check constraints for valid money values and date ranges.

Use PostgreSQL exclusion constraints for resource time-overlap enforcement where appropriate, with a documented migration for required extensions.

Generate actual SQL migrations.

## 6. AUTHENTICATION AND AUTHORIZATION

Implement:

POST /api/v1/auth/register
POST /api/v1/auth/login
POST /api/v1/auth/refresh
POST /api/v1/auth/logout
POST /api/v1/auth/logout-all
POST /api/v1/auth/forgot-password
POST /api/v1/auth/reset-password
POST /api/v1/auth/verify-email
POST /api/v1/auth/resend-verification
GET /api/v1/auth/me
GET /api/v1/auth/sessions
DELETE /api/v1/auth/sessions/:id

Registration flow:

1. Validate details.
2. Check duplicate accounts.
3. Hash password using Argon2id.
4. Create user.
5. Create default business if registration includes business details.
6. Create owner membership.
7. Create default business settings.
8. Create a free/trial subscription where applicable.
9. Write welcome email to transactional outbox.
10. Commit database transaction.
11. Return appropriate response.

Access tokens:

- Short lifetime.
- Signed with environment-configured key.
- Contain minimal trusted claims.
- Use subject, session ID, issued/expiry times and issuer/audience.

Refresh tokens:

- Rotate on every successful refresh.
- Store hashed server-side.
- Detect token reuse.
- Revoke compromised session family.
- Support device-level logout.

Mobile authentication:

- Return access tokens through JSON over HTTPS.
- Use rotating refresh tokens suitable for secure native-device storage.
- Document that mobile clients must use Keychain/Keystore-equivalent secure storage.
- Never put refresh tokens in query strings.

Roles:

- platform_admin
- business_owner
- business_manager
- receptionist
- staff

Implement granular permissions.

Membership must be checked against the database or invalidatable cache.

Do not treat a role supplied in a JWT as permanently authoritative.

For multi-business users, support:

GET /api/v1/me/businesses
POST /api/v1/me/select-business

Alternatively, accept `x-business-id` and verify membership for every request.

Every business-scoped route must resolve an authorized tenant context.

## 7. MOBILE SCREEN TO API IMPLEMENTATION

### Splash screen

GET /api/v1/app/bootstrap

Return:

- minimum supported app version
- latest version
- maintenance mode
- public feature configuration
- authentication support configuration

Do not expose secrets.

### Onboarding screen

POST /api/v1/onboarding/start
GET /api/v1/onboarding/status
PATCH /api/v1/onboarding/business
PATCH /api/v1/onboarding/services
PATCH /api/v1/onboarding/availability
POST /api/v1/onboarding/complete

Allow safe resumption of partially completed onboarding.

### Login screen

Implement all authentication endpoints listed earlier.

### Home dashboard

GET /api/v1/dashboard/summary
GET /api/v1/dashboard/revenue
GET /api/v1/dashboard/upcoming-appointments
GET /api/v1/dashboard/recent-bookings
GET /api/v1/dashboard/top-services
GET /api/v1/dashboard/client-growth
GET /api/v1/dashboard/notifications

Support:

- today
- this_week
- this_month
- previous_month
- custom date range

Return:

- total bookings
- bookings growth
- today's appointments
- revenue
- revenue growth
- active clients
- new clients
- upcoming appointments
- recent payments
- top services
- revenue chart points

Compute real values from database records.

Distinguish completed revenue from pending bookings and unpaid invoices.

### Appointments screen

GET /api/v1/appointments
POST /api/v1/appointments
GET /api/v1/appointments/:id
PATCH /api/v1/appointments/:id
PATCH /api/v1/appointments/:id/status
POST /api/v1/appointments/:id/confirm
POST /api/v1/appointments/:id/reschedule
POST /api/v1/appointments/:id/cancel
POST /api/v1/appointments/:id/complete
POST /api/v1/appointments/:id/no-show
GET /api/v1/appointments/:id/history

Filters:

- status
- date range
- staff
- service
- client
- payment status
- keyword
- pagination

Appointment creation must:

1. Validate tenant and permissions.
2. Validate client.
3. Validate service/package.
4. Validate staff capability.
5. Calculate duration and buffer.
6. Calculate pricing server-side.
7. Verify business hours.
8. Verify staff working hours and time off.
9. Verify slot availability.
10. Prevent concurrent double booking using PostgreSQL transaction and database constraints.
11. Insert appointment and items.
12. Insert staff assignments.
13. Insert status history.
14. Insert outbox notification events.
15. Commit.
16. Invalidate relevant cache entries.

Use idempotency keys for booking creation.

### Calendar screen

GET /api/v1/calendar/day
GET /api/v1/calendar/week
GET /api/v1/calendar/month
GET /api/v1/calendar/availability
GET /api/v1/calendar/blocked-slots
POST /api/v1/calendar/blocked-slots
DELETE /api/v1/calendar/blocked-slots/:id

The API must correctly handle:

- timezones
- overnight boundaries
- staff-specific availability
- cancelled appointments
- holidays
- service buffer times
- daylight-saving transitions

Return calendar event start/end timestamps in UTC with business timezone metadata.

### New booking screen

GET /api/v1/bookings/available-clients
GET /api/v1/bookings/available-services
GET /api/v1/bookings/available-staff
GET /api/v1/bookings/available-slots
POST /api/v1/appointments

Validate all selections again at final submission, even if previously displayed as available.

### Appointment details screen

Implement:

- full appointment details
- client summary
- service details
- assigned staff
- pricing
- payment summary
- notes
- timeline
- call and message-related contact endpoints where required
- reschedule
- complete
- cancel

### Clients screen

GET /api/v1/clients
POST /api/v1/clients
GET /api/v1/clients/:id
PATCH /api/v1/clients/:id
DELETE /api/v1/clients/:id
GET /api/v1/clients/:id/appointments
GET /api/v1/clients/:id/payments
GET /api/v1/clients/:id/statistics
GET /api/v1/clients/:id/communication-history

Search by:

- name
- phone
- email
- tags

Support VIP, new, returning and inactive segments using defined criteria.

### Client profile screen

Return:

- personal information
- birthday
- anniversary
- total bookings
- total spend
- last visit
- preferences
- allergies/notes where authorized
- appointment history
- communication preferences
- communication history

### Services screen

Implement:
GET /api/v1/services
POST /api/v1/services
GET /api/v1/services/:id
PATCH /api/v1/services/:id
DELETE /api/v1/services/:id
PATCH /api/v1/services/:id/status

Also implement service categories and staff-service assignments.

### Packages screen

GET /api/v1/packages
POST /api/v1/packages
GET /api/v1/packages/:id
PATCH /api/v1/packages/:id
DELETE /api/v1/packages/:id

Support multiple services per package and preserve package pricing snapshots when booked.

### Payments screen

GET /api/v1/payments
GET /api/v1/payments/:id
GET /api/v1/payments/summary
POST /api/v1/payments/manual
POST /api/v1/payment-orders
GET /api/v1/invoices
GET /api/v1/invoices/:id
GET /api/v1/invoices/:id/pdf
POST /api/v1/refunds

Support:

- UPI
- cash
- card
- bank transfer
- payment gateway

Build a payment provider adapter for Razorpay, with Stripe optional.

Do not mark payments as successful based only on client-provided status.

Verify gateway payments server-side and handle verified webhooks.

Make capture/refund processing idempotent.

Support partial payments, deposits and multiple payments per invoice.

Create invoices with business-configurable tax behavior.

### Marketing screen

GET /api/v1/marketing/campaigns
POST /api/v1/marketing/campaigns
GET /api/v1/marketing/campaigns/:id
PATCH /api/v1/marketing/campaigns/:id
POST /api/v1/marketing/campaigns/:id/schedule
POST /api/v1/marketing/campaigns/:id/send-now
POST /api/v1/marketing/campaigns/:id/cancel
GET /api/v1/marketing/campaigns/:id/statistics
POST /api/v1/marketing/campaigns/:id/send-test

Support:

- email campaigns
- WhatsApp template campaigns
- optional SMS campaigns
- audience segments
- scheduled delivery
- campaign progress
- per-recipient message status

Coupon endpoints:
GET /api/v1/coupons
POST /api/v1/coupons
PATCH /api/v1/coupons/:id
DELETE /api/v1/coupons/:id
POST /api/v1/coupons/validate

Do not allow promotional messages without applicable consent.

### Reviews screen

GET /api/v1/reviews
GET /api/v1/reviews/summary
GET /api/v1/reviews/:id
POST /api/v1/public/reviews
POST /api/v1/reviews/:id/reply
PATCH /api/v1/reviews/:id/status

Support verified appointment-based review submission where possible.

### Settings screen

GET /api/v1/settings/business
PATCH /api/v1/settings/business

GET /api/v1/settings/booking
PATCH /api/v1/settings/booking

GET /api/v1/settings/notifications
PATCH /api/v1/settings/notifications

GET /api/v1/settings/payment
PATCH /api/v1/settings/payment

GET /api/v1/staff
POST /api/v1/staff
PATCH /api/v1/staff/:id
DELETE /api/v1/staff/:id

GET /api/v1/subscriptions/current
GET /api/v1/subscriptions/plans
GET /api/v1/subscriptions/usage
GET /api/v1/subscriptions/invoices

GET /api/v1/security/sessions
POST /api/v1/security/change-password

Implement permission checks for every sensitive operation.

## 8. PUBLIC CUSTOMER BOOKING API

Create a separate public booking API.

GET /api/v1/public/businesses/:slug
GET /api/v1/public/businesses/:slug/services
GET /api/v1/public/businesses/:slug/packages
GET /api/v1/public/businesses/:slug/availability
POST /api/v1/public/businesses/:slug/appointments
GET /api/v1/public/bookings/:reference
POST /api/v1/public/bookings/:reference/cancel
POST /api/v1/public/bookings/:reference/reschedule

Avoid exposing enumerable booking identifiers as authorization.

Use signed, expiring booking-management tokens or equivalent secure authorization.

Protect public booking endpoints with appropriate rate limiting and abuse prevention.

Do not expose internal notes, private client lists, sensitive staff data or other business records.

## 9. REDIS IMPLEMENTATION

Use Redis for:

- rate limiting
- caching dashboard analytics
- caching service catalog
- caching calendar availability
- short-lived OTP/reset state
- revocation metadata
- job queues
- idempotency acceleration
- transient booking lock assistance

Recommended key namespaces:

- glamsync:cache:business:{businessId}:dashboard:{range}
- glamsync:cache:business:{businessId}:services
- glamsync:cache:business:{businessId}:calendar:{date}
- glamsync:auth:revoked:{sessionId}
- glamsync:lock:booking:{businessId}:{staffId}:{startAt}
- glamsync:rate-limit:{scope}:{identifier}

Implement TTL values based on data type.

Do not use Redis `KEYS` in production requests.

Use SCAN only where unavoidable.

Prefer versioned cache keys or targeted invalidation over wildcard deletion.

Do not rely on Redis availability to prevent double booking.

Define a clear failure policy when Redis is unavailable.

## 10. BULLMQ QUEUES AND WORKERS

Create the following queues:

- email
- whatsapp
- sms
- appointment-reminders
- marketing-campaigns
- webhook-processing
- notification-processing
- outbox-dispatch
- subscription-maintenance
- data-maintenance

Workers must run independently from the API process.

Use:

- deterministic job IDs when appropriate
- exponential backoff
- bounded retries
- concurrency limits
- provider-specific throttling
- persisted delivery state
- structured job logs
- dead-letter handling or failed-job recovery workflows
- graceful shutdown

Do not implement unbounded retries.

Define per-provider retryable and non-retryable errors.

**Email delivery requirement**

Send using Nodemailer SMTP.

Retry transient failures up to **5 total attempts**:

- 1 initial attempt
- 4 retries

Use exponential backoff with jitter where supported.

Do not retry permanent invalid-recipient errors endlessly.

Do not mark an email delivered merely because SMTP accepted it; distinguish accepted/handed-off from confirmed delivery.

**Appointment reminder requirement**

Support:

- confirmation email
- booking reminder 24 hours before
- booking reminder 2 hours before
- cancellation notification
- reschedule notification
- payment receipt
- invoice email

Store reminder configuration per business.

When an appointment changes:

- invalidate obsolete scheduled reminders
- schedule replacement reminders
- check latest appointment status before sending
- prevent duplicate reminders
- ensure no reminders go out for cancelled appointments

Use both event-triggered scheduling and periodic reconciliation for recovery.

**Marketing requirement**

Support:

- campaign scheduling
- audience expansion
- consent filtering
- per-recipient delivery records
- controlled batch processing
- status tracking
- retryable failures
- cancellation of unsent messages

Never create a massive unbounded number of jobs in one synchronous HTTP request.

Use batches and database-backed recipient state.

## 11. TRANSACTIONAL OUTBOX

Implement a transactional outbox pattern.

For any business operation that should trigger a message:

1. Start database transaction.
2. Update business tables.
3. Insert an outbox event.
4. Commit transaction.
5. Separate dispatcher reads pending outbox events.
6. Dispatcher enqueues BullMQ jobs.
7. Workers process jobs.
8. Update delivery state.

Handle dispatcher crashes, queue outages, duplicate processing and uncertain delivery.

Use row locking and SKIP LOCKED for concurrent dispatchers as appropriate.

Never mark an outbox event permanently processed merely because a transient enqueue operation appeared successful without durable state reconciliation.

Guarantee at-least-once processing with idempotent consumers; do not claim exactly-once delivery.

## 12. WHATSAPP BUSINESS CLOUD API

Implement a Meta WhatsApp Cloud API provider adapter.

Features:

- send approved template messages
- send eligible session messages
- receive messages via webhook
- handle delivery statuses
- process inbound text
- process supported interactive replies
- map provider message IDs to internal messages
- store conversation history
- support opt-out processing

Configuration:

- META_GRAPH_API_VERSION
- META_ACCESS_TOKEN
- META_APP_SECRET
- META_WEBHOOK_VERIFY_TOKEN
- META_PHONE_NUMBER_ID
- META_WABA_ID

Never hardcode provider URLs, tokens or API versions.

Implement:

GET /api/v1/webhooks/whatsapp

For webhook verification challenge handling.

POST /api/v1/webhooks/whatsapp

For event reception.

Requirements:

- Verify provider signature against exact raw request bytes using HMAC-SHA256 where applicable.
- Use timing-safe signature comparison.
- Reject invalid signatures.
- Enforce payload limits.
- Record authenticated webhook event idempotently.
- Return quickly after safely persisting the event.
- Process event asynchronously.
- Support duplicate and out-of-order delivery events.
- Log webhook request ID and internal correlation ID.
- Do not log full sensitive message bodies by default.

Create APIs:

GET /api/v1/messaging/conversations
GET /api/v1/messaging/conversations/:id/messages
POST /api/v1/messaging/conversations/:id/messages
GET /api/v1/messaging/templates
POST /api/v1/messaging/send-test
GET /api/v1/messaging/delivery-statistics

For outbound WhatsApp messages:

- respect applicable conversation windows
- use approved templates when required
- validate template variables
- respect customer consent and opt-out requirements
- handle provider rate limits and error codes

Do not build unauthorized WhatsApp Web automation or browser-based bulk messaging.

## 13. EMAIL PROVIDER

Use Nodemailer with configurable SMTP.

Implement:

- SMTP TLS configuration
- optional connection pooling
- template rendering
- plain text and HTML email
- unsubscribe links for marketing email
- provider timeout
- transient/permanent error classification
- delivery attempts
- structured logging
- optional attachments with safe size limits

Templates:

- welcome
- verify email
- forgot password
- booking confirmation
- booking reminder
- booking cancellation
- booking reschedule
- payment receipt
- invoice
- campaign promotion
- subscription expiry
- subscription renewed

Keep rendering separate from queue processing.

Escape user-supplied HTML content.

## 14. PAYMENT WEBHOOKS

Implement Razorpay webhook reception with verified signatures.

POST /api/v1/webhooks/razorpay

Requirements:

- capture raw body
- verify provider signature
- store webhook event
- deduplicate events
- enqueue processing
- update payment state transactionally
- update invoice balance
- update appointment payment status
- create receipt notification event

Do not trust front-end success callbacks as final financial authority.

Implement a payment provider interface so Stripe can be added without changing booking logic.

## 15. LOGGER — MANDATORY

Use Pino and Fastify's integrated logger.

Create:

- src/config/logger.ts
- src/common/logging/request-context.ts
- src/common/logging/redaction.ts

Logging requirements:

- Structured JSON output in production.
- Pretty output in local development.
- Log level configured through environment.
- Request ID on every request.
- Correlation ID across API, outbox and queue jobs.
- Include user ID and business ID where safe.
- Include module, event, duration and outcome.
- Include queue name, job ID, attempts and duration for workers.
- Include provider name and event ID for webhooks.
- Include error code, stack and safe context for failures.
- Redact authorization and cookies.
- Redact passwords, tokens, SMTP credentials and payment secrets.
- Do not log full webhook bodies or personal client details.
- Support log sampling for high-volume successful requests if configured.

Example log shape:

{
"level": "info",
"time": "ISO_TIMESTAMP",
"service": "glamsync-api",
"environment": "production",
"requestId": "uuid",
"businessId": "uuid",
"userId": "uuid",
"module": "appointments",
"event": "appointment.created",
"appointmentId": "uuid",
"durationMs": 45,
"message": "Appointment created successfully"
}

Use `request.log` for HTTP request context.

Use child loggers for modules.

Define predictable event names:

- auth.login.success
- auth.login.failed
- appointment.created
- appointment.rescheduled
- appointment.cancelled
- payment.captured
- payment.failed
- queue.job.started
- queue.job.completed
- queue.job.failed
- webhook.received
- webhook.signature.invalid
- message.sent
- message.failed

Never mix unstructured console logging with application logging.

Provide documentation for:

- log levels
- redaction
- retention
- shipping logs to a collector
- production log rotation when using files

## 16. SCHEDULER

Create a standalone scheduler process.

Use BullMQ Job Schedulers for recurring jobs, using the API supported by the installed BullMQ version.

Do not use deprecated repeatable-job APIs.

Schedules:

- appointment reminder reconciliation
- expired booking hold cleanup
- subscription expiry checks
- subscription usage cycle maintenance
- campaign dispatch reconciliation
- outbox recovery
- old webhook event retention cleanup
- old audit log retention cleanup according to policy
- abandoned job recovery/reporting

Prevent duplicate scheduler registration or execution side effects.

Do not run independent, uncontrolled cron instances in every web server worker.

Handle clock skew and timezones.

## 17. API DESIGN

Base path:

/api/v1

Success:

{
"success": true,
"message": "Operation successful",
"data": {},
"meta": {
"requestId": "uuid"
}
}

Paginated success:

{
"success": true,
"data": [],
"meta": {
"page": 1,
"limit": 20,
"total": 150,
"totalPages": 8,
"requestId": "uuid"
}
}

Error:

{
"success": false,
"error": {
"code": "APPOINTMENT_SLOT_UNAVAILABLE",
"message": "The selected appointment slot is no longer available",
"details": []
},
"meta": {
"requestId": "uuid"
}
}

Use:

- 200 for successful reads
- 201 for creation
- 204 for successful no-content responses
- 400 for malformed requests
- 401 for authentication failures
- 403 for authorization failures
- 404 for inaccessible or missing resources
- 409 for conflicts
- 422 for semantically invalid data
- 429 for rate limits
- 500 for unexpected server errors
- 503 for unavailable critical dependencies

Generate OpenAPI documentation from the actual route schemas.

Ensure API documentation and runtime validation remain synchronized.

## 18. SECURITY

Implement:

- Argon2id password hashing.
- JWT verification.
- Refresh token rotation.
- Login rate limiting.
- Strong input validation.
- Tenant isolation.
- Permission checks.
- Secure webhook verification.
- API abuse controls.
- Safe file upload validation.
- Parameterized Drizzle queries.
- SQL injection resistance.
- Minimal CORS allowlist.
- Trusted proxy configuration.
- Request body limits.
- Secret redaction.
- Audit logs.
- Secure password reset flow.
- Account enumeration protection.
- Environment validation at startup.

Never trust client-supplied price, tax, tenant ownership or appointment status.

Protect sensitive customer profile data.

Ensure public APIs cannot enumerate customer identities.

Provide per-business authorization integration tests.

## 19. PERFORMANCE

Implement:

- PostgreSQL connection pooling.
- Indexed common queries.
- Efficient pagination.
- Redis-backed caching where justified.
- Invalidation after writes.
- Parallel independent dashboard queries where safe.
- Avoid N+1 database queries.
- Query execution timeout.
- API response timing metrics.
- Queue worker concurrency controls.
- Streaming/size limits for uploads.
- Load-test guidance.

Avoid unnecessary caching of volatile booking availability.

Optimize for many business tenants and concurrent customers.

## 20. HEALTH AND OBSERVABILITY

Expose:

GET /health/live
GET /health/ready
GET /health/dependencies

Liveness should not depend on temporary database or Redis availability.

Readiness should verify critical dependencies using bounded timeouts.

Provide optional Prometheus-style metrics at a protected endpoint.

Track:

- HTTP request rate and latency
- API errors
- DB pool utilization
- Redis connectivity
- queue waiting/active/failed counts
- outbox lag
- message delivery success/failure
- webhook processing delays
- appointment conflicts

Never expose sensitive metrics publicly.

## 21. DEPLOYMENT

Generate Docker and Docker Compose support for:

- api
- worker
- scheduler
- PostgreSQL
- Redis

Use environment variables.

Provide separate production deployment instructions when PostgreSQL and Redis are managed services.

Generate PM2 ecosystem configuration with:

- GlamSync-API
- GlamSync-Worker
- GlamSync-Scheduler

Use separate process entry points.

Document:

- database migrations
- environment secret provisioning
- health checks
- log collection
- graceful restart
- backup and restore
- worker drain on shutdown
- Redis persistence
- PostgreSQL backups
- deployment rollback

Never automatically run destructive database synchronization against production.

## 22. REQUIRED PACKAGE SCRIPTS

Create:

- pnpm dev
- pnpm dev:api
- pnpm dev:worker
- pnpm dev:scheduler
- pnpm build
- pnpm start
- pnpm start:worker
- pnpm start:scheduler
- pnpm db:generate
- pnpm db:migrate
- pnpm db:studio
- pnpm db:seed
- pnpm lint
- pnpm typecheck
- pnpm test
- pnpm test:unit
- pnpm test:integration
- pnpm test:security

Development scripts must start actual required services, not assume workers are running when only the API has started.

## 23. TESTING

Implement meaningful tests.

Unit tests:

- pricing calculations
- permission checks
- date/time calculations
- message retry classification
- status transitions
- subscription usage limits

Integration tests:

- user registration
- login and refresh rotation
- tenant switching
- business isolation
- service creation
- package creation
- client creation
- appointment creation
- appointment rescheduling
- appointment cancellation
- payment reconciliation
- webhook deduplication
- outbox delivery
- BullMQ retry behavior

Concurrency tests:

- Two requests booking the same staff slot.
- Two users attempting simultaneous payment reconciliation.
- Duplicate provider webhook events.
- Concurrent subscription usage increments.

Security tests:

- Cross-business record access.
- Malformed JWT.
- Revoked session.
- Unauthorized staff access.
- Invalid webhook signatures.
- Invalid public booking token.
- Forged payment success.

Use isolated test databases and test Redis instances.

Do not let tests send real emails, WhatsApp messages or payment requests.

## 24. DEVELOPMENT SEED DATA

Create realistic demo data.

Business:
GlamSync Demo Beauty Studio

Demo owner:
Riya Mehta

Example services:

- Bridal Makeup
- Party Makeup
- Engagement Makeup
- Hair Styling
- Saree Draping
- Facial Therapy

Example packages:

- Bridal Premium
- Party Ready
- Engagement Glow

Seed:

- 1 owner
- 2 managers/staff users
- 5 staff profiles
- 30 clients
- 15 services
- 5 packages
- 100 appointments
- invoices and payments
- marketing campaigns
- reviews
- business settings
- subscription plan

Seed data must be deterministic where possible.

Demo credentials must only be enabled in development/test environments.

## 25. ENVIRONMENT VARIABLES

Create a complete `.env.example` including:

NODE_ENV=development
PORT=4003
HOST=127.0.0.1
API_PREFIX=/api/v1

DATABASE_URL=
DATABASE_POOL_MAX=20

REDIS_URL=
REDIS_PREFIX=glamsync

JWT_ACCESS_SECRET=
JWT_REFRESH_SECRET=
JWT_ACCESS_TTL=15m
JWT_REFRESH_TTL=7d

APP_URL=
PUBLIC_BOOKING_URL=
ALLOWED_ORIGINS=

SMTP_HOST=
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=
SMTP_PASS=
SMTP_FROM_EMAIL=
SMTP_FROM_NAME=GlamSync

META_GRAPH_API_VERSION=
META_ACCESS_TOKEN=
META_APP_SECRET=
META_WEBHOOK_VERIFY_TOKEN=
META_PHONE_NUMBER_ID=
META_WABA_ID=

RAZORPAY_KEY_ID=
RAZORPAY_KEY_SECRET=
RAZORPAY_WEBHOOK_SECRET=

S3_ENDPOINT=
S3_REGION=
S3_BUCKET=
S3_ACCESS_KEY_ID=
S3_SECRET_ACCESS_KEY=

LOG_LEVEL=info
LOG_PRETTY=true
LOG_REDACT=true

QUEUE_EMAIL_ATTEMPTS=5
QUEUE_WORKER_CONCURRENCY=5
QUEUE_DEFAULT_BACKOFF_MS=30000

DEFAULT_TIMEZONE=Asia/Kolkata
DEFAULT_CURRENCY=INR

The `.env.example` must use placeholders, never live credentials.

Use startup validation and fail fast on invalid mandatory configuration.

## 26. IMPLEMENTATION SEQUENCE

Work in this order:

Phase 1: Foundation, Fastify, logging, env, PostgreSQL, Redis, Drizzle, Docker.

Phase 2: Database schema and migrations.

Phase 3: Authentication, user sessions, businesses, tenancy, roles and permissions.

Phase 4: Staff, services, packages, clients and availability.

Phase 5: Appointment booking engine and calendar.

Phase 6: Payments, invoices, refunds and reconciliations.

Phase 7: Redis cache, transactional outbox, BullMQ workers and scheduler.

Phase 8: Nodemailer, WhatsApp, SMS abstraction and webhooks.

Phase 9: Marketing, coupons, reviews, notifications and settings.

Phase 10: Subscriptions, analytics and public booking.

Phase 11: Testing, security, performance, deployment and documentation.

Do not proceed to dependent phases while compilation errors or broken migrations remain.

## 27. DEFINITION OF DONE

The backend is finished only when:

1. The `api/` folder contains all implementation files.
2. All dependencies install successfully.
3. TypeScript compilation passes.
4. ESLint passes.
5. Drizzle migrations execute successfully.
6. Seed data can be inserted.
7. API starts successfully.
8. Worker starts independently.
9. Scheduler starts independently.
10. OpenAPI documentation loads.
11. Login and refresh-token rotation work.
12. Tenant isolation tests pass.
13. Appointment conflict prevention works under concurrency.
14. Email jobs are persisted and retried appropriately.
15. WhatsApp webhook signature verification works.
16. Duplicate webhooks are safely ignored or reconciled.
17. Queued messages and delivery statuses persist correctly.
18. Audit logs and structured logs are generated.
19. Health endpoints work.
20. Tests pass.
21. README includes installation, configuration, deployment and troubleshooting instructions.

**Final instruction:**

Start by inspecting the existing repository. Create a concise implementation plan, then implement the application inside `api/`. Generate working source files and run available validation commands. Do not merely print code in chat when you have filesystem access.

At completion provide:

- implemented module summary
- important files created
- migration commands
- startup commands
- test results
- unresolved external integration requirements
- any genuine blockers

Do not claim production readiness if critical tests or integrations are unverified.
