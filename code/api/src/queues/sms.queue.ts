import { getQueue } from './queue-client.js';
import { QUEUE_NAMES } from './queue-names.js';
import { DEFAULT_JOB_OPTIONS } from '../config/queue.js';

export interface SmsJobData {
  businessId: string;
  to: string;
  body: string;
  outboundMessageId?: string;
}

export async function enqueueSmsJob(data: SmsJobData, jobId?: string): Promise<void> {
  const queue = getQueue(QUEUE_NAMES.SMS);
  await queue.add('send-sms', data, { ...DEFAULT_JOB_OPTIONS, attempts: 3, jobId });
}
