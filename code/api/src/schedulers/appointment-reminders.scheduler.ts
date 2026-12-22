import { and, eq, gte, lte } from 'drizzle-orm';
import { createModuleLogger } from '../config/logger.js';
import { db } from '../db/client.js';
import { appointments } from '../db/schema/appointments.js';
import { scheduleReminderJob, reminderJobId } from '../queues/reminder.queue.js';
import { getQueue } from '../queues/queue-client.js';
import { QUEUE_NAMES } from '../queues/queue-names.js';

const log = createModuleLogger('appointment-reminders-scheduler');

const REMINDER_WINDOWS = [
  { type: '24h' as const, hoursBefore: 24, toleranceMinutes: 20 },
  { type: '2h' as const, hoursBefore: 2, toleranceMinutes: 10 },
];

/**
 * Periodic reconciliation pass: for each reminder window, finds active
 * (pending/confirmed) appointments whose reminder time has just arrived and
 * ensures a reminder job exists for them. This is the recovery path for
 * reminders that should have been scheduled at booking/confirm time but
 * were missed (e.g. a process restart) — event-triggered scheduling at
 * booking time is the primary path; this is the backstop.
 */
async function reconcileReminders(): Promise<void> {
  const queue = getQueue(QUEUE_NAMES.APPOINTMENT_REMINDERS);

  for (const window of REMINDER_WINDOWS) {
    const targetTime = new Date(Date.now() + window.hoursBefore * 60 * 60 * 1000);
    const rangeStart = new Date(targetTime.getTime() - window.toleranceMinutes * 60 * 1000);
    const rangeEnd = new Date(targetTime.getTime() + window.toleranceMinutes * 60 * 1000);

    const dueAppointments = await db
      .select()
      .from(appointments)
      .where(
        and(
          gte(appointments.startAt, rangeStart),
          lte(appointments.startAt, rangeEnd),
          eq(appointments.status, 'confirmed'),
        ),
      );

    for (const appointment of dueAppointments) {
      const jobId = reminderJobId(appointment.id, window.type);
      const existing = await queue.getJob(jobId);
      if (existing) continue;

      const fireAt = new Date(appointment.startAt.getTime() - window.hoursBefore * 60 * 60 * 1000);
      await scheduleReminderJob(
        { businessId: appointment.businessId, appointmentId: appointment.id, reminderType: window.type },
        fireAt.getTime() > Date.now() ? fireAt : new Date(),
      );
      log.info({ event: 'reminder.reconciled', appointmentId: appointment.id, reminderType: window.type }, 'Reconciled missing reminder job');
    }
  }
}

export async function registerAppointmentReminderScheduler() {
  const queue = getQueue(QUEUE_NAMES.APPOINTMENT_REMINDERS);

  await queue.upsertJobScheduler(
    'reminder-reconciliation',
    { every: 5 * 60_000 },
    { name: 'reminder-reconciliation', data: {} },
  );

  log.info({ event: 'scheduler.registered', job: 'reminder-reconciliation' }, 'Reminder reconciliation scheduler registered');
  return queue;
}

export { reconcileReminders };
