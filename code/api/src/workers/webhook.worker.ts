import { Worker, type Job } from 'bullmq';
import { eq } from 'drizzle-orm';
import { createBullMqRedisConnection } from '../config/redis.js';
import { QUEUE_NAMES } from '../queues/queue-names.js';
import { QUEUE_PREFIX, WORKER_CONCURRENCY } from '../config/queue.js';
import { createModuleLogger } from '../config/logger.js';
import { db } from '../db/client.js';
import { webhookEvents } from '../db/schema/webhook-events.js';
import { processRazorpayWebhookEvent } from '../modules/_shared/webhooks/razorpay-webhook-processor.js';
import type { WebhookProcessingJobData } from '../queues/webhook.queue.js';

const log = createModuleLogger('webhook-worker');

async function processWebhookJob(job: Job<WebhookProcessingJobData>): Promise<void> {
  const { webhookEventId, provider } = job.data;

  log.info({ event: 'queue.job.started', queue: QUEUE_NAMES.WEBHOOK_PROCESSING, jobId: job.id, provider }, 'Processing webhook event');

  const [event] = await db.select().from(webhookEvents).where(eq(webhookEvents.id, webhookEventId)).limit(1);
  if (!event) {
    log.warn({ event: 'webhook.event_missing', webhookEventId }, 'Webhook event row not found, skipping');
    return;
  }

  if (event.status === 'processed') {
    log.info({ event: 'webhook.already_processed', webhookEventId }, 'Webhook event already processed, skipping');
    return;
  }

  try {
    if (provider === 'razorpay') {
      await processRazorpayWebhookEvent(event);
    } else {
      log.warn({ event: 'webhook.unknown_provider', provider }, 'No processor registered for provider');
    }

    await db
      .update(webhookEvents)
      .set({ status: 'processed', processedAt: new Date() })
      .where(eq(webhookEvents.id, webhookEventId));
  } catch (err) {
    await db
      .update(webhookEvents)
      .set({ status: 'failed', lastError: err instanceof Error ? err.message : 'Unknown error' })
      .where(eq(webhookEvents.id, webhookEventId));
    throw err;
  }
}

export function createWebhookWorker(): Worker<WebhookProcessingJobData> {
  const connection = createBullMqRedisConnection('glamsync-webhook-worker');
  const worker = new Worker<WebhookProcessingJobData>(QUEUE_NAMES.WEBHOOK_PROCESSING, processWebhookJob, {
    connection,
    prefix: QUEUE_PREFIX,
    concurrency: WORKER_CONCURRENCY,
  });

  worker.on('failed', (job, err) => {
    log.error({ event: 'queue.job.failed', queue: QUEUE_NAMES.WEBHOOK_PROCESSING, jobId: job?.id, err }, 'Webhook job failed');
  });

  return worker;
}
