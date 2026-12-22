import { getQueue } from './queue-client.js';
import { QUEUE_NAMES } from './queue-names.js';
import { DEFAULT_JOB_OPTIONS } from '../config/queue.js';

export interface ReminderJobData {
  businessId: string;
  appointmentId: string;
  reminderType: '24h' | '2h';
}

/**
 * Enqueues a reminder with a deterministic jobId (businessId + appointmentId
 * + reminderType) and a computed delay so BullMQ fires it at the right
 * wall-clock time. Using a deterministic ID lets a reschedule/cancellation
 * safely call this again or remove the job without creating duplicates.
 */
export async function scheduleReminderJob(data: ReminderJobData, fireAt: Date): Promise<void> {
  const queue = getQueue(QUEUE_NAMES.APPOINTMENT_REMINDERS);
  const jobId = reminderJobId(data.appointmentId, data.reminderType);
  const delay = Math.max(0, fireAt.getTime() - Date.now());

  await queue.add('send-reminder', data, { ...DEFAULT_JOB_OPTIONS, jobId, delay });
}

export async function cancelReminderJobs(appointmentId: string): Promise<void> {
  const queue = getQueue(QUEUE_NAMES.APPOINTMENT_REMINDERS);
  for (const reminderType of ['24h', '2h'] as const) {
    const job = await queue.getJob(reminderJobId(appointmentId, reminderType));
    if (job) await job.remove();
  }
}

export function reminderJobId(appointmentId: string, reminderType: '24h' | '2h'): string {
  return `reminder:${appointmentId}:${reminderType}`;
}
