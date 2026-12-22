import { db } from '../../../db/client.js';
import { OutboxRepository } from './outbox.repository.js';
import { OutboundMessagesRepository } from '../../marketing/outbound-messages.repository.js';
import { BusinessesRepository } from '../../settings/businesses.repository.js';
import { SettingsRepository } from '../../settings/settings.repository.js';
import { ClientsRepository } from '../../clients/clients.repository.js';
import { AppointmentsRepository } from '../../appointments/appointments.repository.js';
import { GoogleCalendarService } from '../../integrations/google-calendar.service.js';
import { enqueueEmailJob } from '../../../queues/email.queue.js';
import { env } from '../../../config/env.js';
import { formatInTimezone } from '../../../common/dates/timezone.js';
import { minorToDisplay } from '../../../common/money/money.js';
import { createModuleLogger } from '../../../config/logger.js';
import { OUTBOX_EVENT_TYPES } from './outbox-events.js';
import type { OutboxEvent } from '../../../db/schema/outbox.js';
import type { Business } from '../../../db/schema/businesses.js';

const log = createModuleLogger('outbox-dispatcher');
const outboxRepo = new OutboxRepository(db);
const outboundMessagesRepo = new OutboundMessagesRepository(db);
const businessesRepo = new BusinessesRepository(db);
const settingsRepo = new SettingsRepository(db);
const clientsRepo = new ClientsRepository(db);
const appointmentsRepo = new AppointmentsRepository(db);
const calendarService = new GoogleCalendarService();

const STUCK_PROCESSING_MS = 5 * 60 * 1000;
const RETRY_BACKOFF_BASE_MS = 30_000;
const MAX_OUTBOX_ATTEMPTS = 8;

/**
 * Translates a single outbox event into the appropriate downstream queue
 * job(s). Runs inside the dispatcher's claim loop — never mutates business
 * tables, only reads them for notification context and enqueues jobs.
 */
async function findBusinessWithRetry(businessId: string): Promise<Awaited<ReturnType<typeof businessesRepo.findById>>> {
  // A pooled/load-balanced Postgres connection (e.g. a transaction-mode
  // pooler) can occasionally serve a read against a backend that has not
  // yet seen a just-committed row. A couple of short retries absorbs that
  // without masking a genuine data problem — see dispatchEvent below.
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const business = await businessesRepo.findById(businessId);
    if (business) return business;
    if (attempt < 2) await new Promise((resolve) => setTimeout(resolve, 150 * (attempt + 1)));
  }
  return undefined;
}

/**
 * Google Calendar sync for the four appointment lifecycle events. Kept as a
 * standalone step run for every appointment event, independent of whatever
 * the switch below does with email:
 *
 *  - It must never run only when the client has an email address — the
 *    switch case below early-returns on `!client?.email`, which has nothing
 *    to do with whether the business's own calendar should be updated.
 *  - A calendar failure must never fail the outbox event (and so retry — and
 *    re-send — the OTHER side effects of this same event, like a
 *    confirmation email that already succeeded). It is caught and logged
 *    here, never re-thrown.
 *  - CREATED and CONFIRMED can both reach this for the same appointment
 *    (see appointments.service.ts); only the first one to arrive creates
 *    the event, guarded by the appointment's own googleCalendarEventId.
 */
async function syncGoogleCalendar(event: OutboxEvent, business: Business): Promise<void> {
  const isAppointmentEvent = (
    [
      OUTBOX_EVENT_TYPES.APPOINTMENT_CREATED,
      OUTBOX_EVENT_TYPES.APPOINTMENT_CONFIRMED,
      OUTBOX_EVENT_TYPES.APPOINTMENT_CANCELLED,
      OUTBOX_EVENT_TYPES.APPOINTMENT_RESCHEDULED,
    ] as string[]
  ).includes(event.eventType);
  if (!isAppointmentEvent) return;

  const payload = event.payload as { appointmentId: string };
  try {
    if (!calendarService.isConfigured) return;

    const appointment = await appointmentsRepo.findById(business.id, payload.appointmentId);
    if (!appointment) return; // nothing to sync if the appointment itself is gone

    if (event.eventType === OUTBOX_EVENT_TYPES.APPOINTMENT_CANCELLED) {
      if (appointment.googleCalendarEventId) {
        await calendarService.deleteEvent(business.id, appointment.googleCalendarEventId);
      }
      return;
    }

    const client = await clientsRepo.findById(business.id, appointment.clientId);
    const details = {
      appointmentId: appointment.id,
      startAt: appointment.startAt,
      endAt: appointment.endAt,
      timezone: business.timezone,
      summary: client ? `${client.fullName} — ${business.name}` : business.name,
      location: appointment.location ?? undefined,
    };

    if (event.eventType === OUTBOX_EVENT_TYPES.APPOINTMENT_RESCHEDULED && appointment.googleCalendarEventId) {
      await calendarService.updateEvent(business.id, appointment.googleCalendarEventId, details);
      return;
    }

    // CREATED, CONFIRMED, or a RESCHEDULED appointment that was never synced
    // in the first place (e.g. Calendar was connected after it was booked).
    if (!appointment.googleCalendarEventId) {
      const googleEventId = await calendarService.createEvent(business.id, details);
      if (googleEventId) {
        await appointmentsRepo.update(business.id, appointment.id, { googleCalendarEventId: googleEventId });
      }
    }
  } catch (err) {
    log.error(
      { err, businessId: business.id, appointmentId: payload.appointmentId, event: 'google_calendar.sync_failed' },
      'Google Calendar sync failed for outbox event',
    );
  }
}

async function dispatchEvent(event: OutboxEvent): Promise<void> {
  const business = await findBusinessWithRetry(event.businessId);
  if (!business) {
    // A missing business for an existing outbox event indicates a real data
    // problem (e.g. a referential integrity gap), not a transient failure —
    // but we still route it through the normal retry/dead-letter path
    // rather than silently discarding it, so it surfaces in monitoring
    // instead of being marked "processed" despite never being dispatched.
    throw new Error(`Business ${event.businessId} not found for outbox event ${event.id}`);
  }

  await syncGoogleCalendar(event, business);

  switch (event.eventType) {
    case OUTBOX_EVENT_TYPES.APPOINTMENT_CREATED:
    case OUTBOX_EVENT_TYPES.APPOINTMENT_CONFIRMED:
    case OUTBOX_EVENT_TYPES.APPOINTMENT_CANCELLED:
    case OUTBOX_EVENT_TYPES.APPOINTMENT_RESCHEDULED: {
      const payload = event.payload as { clientId: string; startAt: string; appointmentId?: string };
      const client = await clientsRepo.findById(event.businessId, payload.clientId);
      if (!client?.email) return;

      const templateCode = {
        [OUTBOX_EVENT_TYPES.APPOINTMENT_CREATED]: 'booking_confirmation',
        [OUTBOX_EVENT_TYPES.APPOINTMENT_CONFIRMED]: 'booking_confirmation',
        [OUTBOX_EVENT_TYPES.APPOINTMENT_CANCELLED]: 'booking_cancellation',
        [OUTBOX_EVENT_TYPES.APPOINTMENT_RESCHEDULED]: 'booking_reschedule',
      }[event.eventType]!;

      const outboundMessage = await outboundMessagesRepo.create({
        businessId: event.businessId,
        clientId: client.id,
        channel: 'email',
        provider: 'smtp',
        recipient: client.email,
        status: 'queued',
      });

      await enqueueEmailJob({
        businessId: event.businessId,
        to: client.email,
        templateCode,
        variables: {
          clientName: client.fullName,
          businessName: business.name,
          businessAddress: [business.address, business.city, business.state].filter(Boolean).join(', ') || null,
          businessPhone: business.phone ?? null,
          businessEmail: business.email ?? null,
          startAtLocal: formatInTimezone(new Date(payload.startAt), business.timezone, 'PPpp'),
          appointmentUrl: payload.appointmentId
            ? `${env.APP_URL}/appointments/${payload.appointmentId}`
            : null,
        },
        outboundMessageId: outboundMessage.id,
        correlationId: event.correlationId ?? event.id,
      });
      return;
    }

    case OUTBOX_EVENT_TYPES.PAYMENT_CAPTURED: {
      const payload = event.payload as {
        clientId: string; amountMinor: number; currency: string;
        mrNumber?: string; referenceNumber?: string; paymentMethod?: string; balanceMinor?: number;
      };

      // Respect business setting — skip receipt if disabled
      const bizSettings = await settingsRepo.getForBusiness(event.businessId);
      const ps = (bizSettings?.paymentSettings ?? {}) as Record<string, unknown>;
      const sendReceipts = (ps.sendPaymentReceipts as boolean) ?? true;
      if (!sendReceipts) return;

      const client = await clientsRepo.findById(event.businessId, payload.clientId);
      if (!client?.email) return;

      const outboundMessage = await outboundMessagesRepo.create({
        businessId: event.businessId,
        clientId: client.id,
        channel: 'email',
        provider: 'smtp',
        recipient: client.email,
        status: 'queued',
      });

      const paymentDate = new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
      const methodLabel = (payload.paymentMethod ?? 'cash').replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

      await enqueueEmailJob({
        businessId: event.businessId,
        to: client.email,
        templateCode: 'payment_receipt',
        variables: {
          clientName: client.fullName,
          businessName: business.name,
          businessAddress: [business.address, business.city, business.state].filter(Boolean).join(', ') || null,
          businessPhone: business.phone ?? null,
          businessEmail: business.email ?? null,
          amountDisplay: minorToDisplay(payload.amountMinor, payload.currency),
          mrNumber: payload.mrNumber ?? '—',
          paymentDate,
          paymentMethod: methodLabel,
          referenceNumber: payload.referenceNumber ?? null,
          balanceDisplay: (payload.balanceMinor != null && payload.balanceMinor > 0)
            ? minorToDisplay(payload.balanceMinor, payload.currency)
            : null,
        },
        outboundMessageId: outboundMessage.id,
        correlationId: event.correlationId ?? event.id,
      });
      return;
    }

    default:
      log.info({ event: 'outbox.dispatch.unhandled_type', outboxEventId: event.id, eventType: event.eventType }, 'No dispatcher registered for event type');
  }
}

/**
 * Claims and dispatches a batch of pending outbox events. Uses
 * SELECT ... FOR UPDATE SKIP LOCKED (see OutboxRepository.claimBatch) so
 * multiple dispatcher instances can run concurrently without double
 * processing. Guarantees at-least-once delivery with idempotent consumers
 * (each downstream job carries a deterministic jobId where duplication
 * would matter) — never exactly-once.
 */
export async function runOutboxDispatchCycle(batchSize = 20): Promise<number> {
  const events = await outboxRepo.claimBatch(batchSize);

  for (const event of events) {
    try {
      await dispatchEvent(event);
      await outboxRepo.markProcessed(event.id);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown dispatch error';
      if (event.attempts + 1 >= MAX_OUTBOX_ATTEMPTS) {
        await outboxRepo.markDead(event.id, message);
        log.error(
          { event: 'outbox.dispatch.dead', outboxEventId: event.id, correlationId: event.correlationId, attempts: event.attempts + 1 },
          'Outbox event exhausted retries',
        );
      } else {
        const backoffMs = RETRY_BACKOFF_BASE_MS * 2 ** event.attempts;
        await outboxRepo.markFailed(event.id, message, new Date(Date.now() + backoffMs));
        log.warn(
          { event: 'outbox.dispatch.retry', outboxEventId: event.id, correlationId: event.correlationId, attempts: event.attempts + 1, backoffMs },
          'Outbox dispatch failed, will retry',
        );
      }
    }
  }

  return events.length;
}

export async function reclaimStuckOutboxEvents(): Promise<number> {
  return outboxRepo.reclaimStuck(STUCK_PROCESSING_MS);
}
