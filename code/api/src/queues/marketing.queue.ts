import { getQueue } from './queue-client.js';
import { QUEUE_NAMES } from './queue-names.js';
import { DEFAULT_JOB_OPTIONS } from '../config/queue.js';

export interface MarketingBatchJobData {
  businessId: string;
  campaignId: string;
  recipientIds: string[];
}

export async function enqueueMarketingBatch(data: MarketingBatchJobData): Promise<void> {
  const queue = getQueue(QUEUE_NAMES.MARKETING_CAMPAIGNS);
  await queue.add('send-campaign-batch', data, DEFAULT_JOB_OPTIONS);
}
