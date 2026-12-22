import { Worker, type Job } from 'bullmq';
import { createBullMqRedisConnection } from '../config/redis.js';
import { QUEUE_NAMES } from '../queues/queue-names.js';
import { QUEUE_PREFIX, WORKER_CONCURRENCY } from '../config/queue.js';
import { createModuleLogger } from '../config/logger.js';
import { MetaCloudWhatsappProvider } from '../providers/whatsapp/meta-cloud.provider.js';
import { OutboundMessagesRepository } from '../modules/marketing/outbound-messages.repository.js';
import { db } from '../db/client.js';
import type { WhatsappJobData } from '../queues/whatsapp.queue.js';

const log = createModuleLogger('whatsapp-worker');
const whatsappProvider = new MetaCloudWhatsappProvider();
const outboundMessagesRepo = new OutboundMessagesRepository(db);

async function processWhatsappJob(job: Job<WhatsappJobData>): Promise<void> {
  const { to, templateCode, variables, outboundMessageId } = job.data;

  log.info({ event: 'queue.job.started', queue: QUEUE_NAMES.WHATSAPP, jobId: job.id, attempt: job.attemptsMade + 1 }, 'Processing WhatsApp job');

  if (!whatsappProvider.isConfigured) {
    log.warn({ event: 'message.failed', jobId: job.id, reason: 'not_configured' }, 'WhatsApp provider not configured; skipping');
    if (outboundMessageId) {
      await outboundMessagesRepo.markFailed(outboundMessageId, 'NOT_CONFIGURED', 'WhatsApp is not configured', job.attemptsMade);
    }
    return;
  }

  try {
    const result = await whatsappProvider.sendTemplate({ to, templateName: templateCode, variables });
    if (outboundMessageId) {
      await outboundMessagesRepo.markSent(outboundMessageId, result.providerMessageId);
    }
    log.info({ event: 'message.sent', queue: QUEUE_NAMES.WHATSAPP, jobId: job.id }, 'WhatsApp message sent');
  } catch (err) {
    const retryable = (err as { retryable?: boolean }).retryable ?? true;
    if (!retryable) {
      if (outboundMessageId) {
        await outboundMessagesRepo.markFailed(outboundMessageId, 'PERMANENT', (err as Error).message, job.attemptsMade);
      }
      return;
    }
    if (outboundMessageId) {
      await outboundMessagesRepo.incrementRetry(outboundMessageId, job.attemptsMade + 1);
    }
    throw err;
  }
}

export function createWhatsappWorker(): Worker<WhatsappJobData> {
  const connection = createBullMqRedisConnection('glamsync-whatsapp-worker');
  const worker = new Worker<WhatsappJobData>(QUEUE_NAMES.WHATSAPP, processWhatsappJob, {
    connection,
    prefix: QUEUE_PREFIX,
    concurrency: WORKER_CONCURRENCY,
  });

  worker.on('failed', (job, err) => {
    log.error({ event: 'queue.job.failed', queue: QUEUE_NAMES.WHATSAPP, jobId: job?.id, err }, 'WhatsApp job failed');
  });

  return worker;
}
