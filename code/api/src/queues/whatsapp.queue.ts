import { getQueue } from './queue-client.js';
import { QUEUE_NAMES } from './queue-names.js';
import { DEFAULT_JOB_OPTIONS } from '../config/queue.js';

export interface WhatsappJobData {
  businessId: string;
  to: string;
  templateCode: string;
  variables: Record<string, unknown>;
  outboundMessageId?: string;
}

export async function enqueueWhatsappJob(data: WhatsappJobData, jobId?: string): Promise<void> {
  const queue = getQueue(QUEUE_NAMES.WHATSAPP);
  await queue.add('send-whatsapp', data, { ...DEFAULT_JOB_OPTIONS, attempts: 3, jobId });
}
