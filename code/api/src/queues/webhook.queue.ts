import { getQueue } from './queue-client.js';
import { QUEUE_NAMES } from './queue-names.js';
import { DEFAULT_JOB_OPTIONS } from '../config/queue.js';

export interface WebhookProcessingJobData {
  webhookEventId: string;
  provider: string;
}

export async function enqueueWebhookProcessing(data: WebhookProcessingJobData): Promise<void> {
  const queue = getQueue(QUEUE_NAMES.WEBHOOK_PROCESSING);
  await queue.add('process-webhook', data, {
    ...DEFAULT_JOB_OPTIONS,
    attempts: 5,
    jobId: `webhook:${data.provider}:${data.webhookEventId}`,
  });
}
