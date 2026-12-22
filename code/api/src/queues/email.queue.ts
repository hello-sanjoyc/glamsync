import { getQueue } from './queue-client.js';
import { QUEUE_NAMES } from './queue-names.js';
import { EMAIL_JOB_OPTIONS } from '../config/queue.js';

export interface EmailJobData {
  businessId: string;
  to: string;
  templateCode: string;
  variables: Record<string, unknown>;
  outboundMessageId?: string;
  /** Traces this job back to the outbox event / HTTP request that triggered it. */
  correlationId?: string;
}

export async function enqueueEmailJob(data: EmailJobData, jobId?: string): Promise<void> {
  const queue = getQueue(QUEUE_NAMES.EMAIL);
  await queue.add('send-email', data, { ...EMAIL_JOB_OPTIONS, jobId });
}
