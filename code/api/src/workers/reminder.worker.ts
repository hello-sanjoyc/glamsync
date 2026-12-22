import { Worker, type Job } from 'bullmq';
import { eq, and } from 'drizzle-orm';
import { createBullMqRedisConnection } from '../config/redis.js';
import { QUEUE_NAMES } from '../queues/queue-names.js';
import { QUEUE_PREFIX, WORKER_CONCURRENCY } from '../config/queue.js';
import { createModuleLogger } from '../config/logger.js';
import { db } from '../db/client.js';
import { appointments } from '../db/schema/appointments.js';
import { clients } from '../db/schema/clients.js';
import { businesses } from '../db/schema/businesses.js';
import { formatInTimezone } from '../common/dates/timezone.js';
import { enqueueEmailJob } from '../queues/email.queue.js';
import { env } from '../config/env.js';
import { OutboundMessagesRepository } from '../modules/marketing/outbound-messages.repository.js';
import { reconcileReminders } from '../schedulers/appointment-reminders.scheduler.js';
import type { ReminderJobData } from '../queues/reminder.queue.js';

const log = createModuleLogger('reminder-worker');
const outboundMessagesRepo = new OutboundMessagesRepository(db);

async function processReminderJob(job: Job<ReminderJobData | Record<string, never>>): Promise<void> {
  if (job.name === 'reminder-reconciliation') {
    await reconcileReminders();
    return;
  }

  const { businessId, appointmentId, reminderType } = job.data as ReminderJobData;

  log.info({ event: 'queue.job.started', queue: QUEUE_NAMES.APPOINTMENT_REMINDERS, jobId: job.id }, 'Processing reminder job');

  // Re-check the latest appointment status at send time — a cancellation or
  // reschedule that happened after this job was scheduled must prevent the
  // reminder from going out (the scheduling side also removes/replaces the
  // job, but this is the final, authoritative guard).
  const [appointment] = await db
    .select()
    .from(appointments)
    .where(and(eq(appointments.businessId, businessId), eq(appointments.id, appointmentId)))
    .limit(1);

  if (!appointment || appointment.status === 'cancelled' || appointment.status === 'no_show') {
    log.info({ event: 'reminder.skipped', jobId: job.id, appointmentId, status: appointment?.status }, 'Skipping reminder for non-active appointment');
    return;
  }

  const [client] = await db.select().from(clients).where(eq(clients.id, appointment.clientId)).limit(1);
  const [business] = await db.select().from(businesses).where(eq(businesses.id, businessId)).limit(1);
  if (!client?.email || !business) {
    log.info({ event: 'reminder.skipped', jobId: job.id, appointmentId, reason: 'no_client_email' }, 'Skipping reminder — no client email on file');
    return;
  }

  const outboundMessage = await outboundMessagesRepo.create({
    businessId,
    clientId: client.id,
    channel: 'email',
    provider: 'smtp',
    recipient: client.email,
    appointmentId,
    status: 'queued',
  });

  await enqueueEmailJob(
    {
      businessId,
      to: client.email,
      templateCode: 'booking_reminder',
      variables: {
        clientName: client.fullName,
        businessName: business.name,
        businessAddress: [business.address, business.city, business.state].filter(Boolean).join(', ') || null,
        businessPhone: business.phone ?? null,
        businessEmail: business.email ?? null,
        startAtLocal: formatInTimezone(appointment.startAt, business.timezone, 'PPpp'),
        appointmentUrl: `${env.APP_URL}/appointments/${appointmentId}`,
      },
      outboundMessageId: outboundMessage.id,
    },
    `reminder-email:${appointmentId}:${reminderType}`,
  );
}

export function createReminderWorker(): Worker<ReminderJobData | Record<string, never>> {
  const connection = createBullMqRedisConnection('glamsync-reminder-worker');
  const worker = new Worker<ReminderJobData | Record<string, never>>(QUEUE_NAMES.APPOINTMENT_REMINDERS, processReminderJob, {
    connection,
    prefix: QUEUE_PREFIX,
    concurrency: WORKER_CONCURRENCY,
  });

  worker.on('failed', (job, err) => {
    log.error({ event: 'queue.job.failed', queue: QUEUE_NAMES.APPOINTMENT_REMINDERS, jobId: job?.id, err }, 'Reminder job failed');
  });

  return worker;
}
