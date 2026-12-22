import { Worker, type Job } from 'bullmq';
import { createBullMqRedisConnection } from '../config/redis.js';
import { QUEUE_NAMES } from '../queues/queue-names.js';
import { QUEUE_PREFIX, WORKER_CONCURRENCY } from '../config/queue.js';
import { createModuleLogger } from '../config/logger.js';
import { UnconfiguredSmsProvider } from '../providers/sms/sms.provider.js';
import { OutboundMessagesRepository } from '../modules/marketing/outbound-messages.repository.js';
import { db } from '../db/client.js';
import type { SmsJobData } from '../queues/sms.queue.js';

const log = createModuleLogger('sms-worker');
const smsProvider = new UnconfiguredSmsProvider();
const outboundMessagesRepo = new OutboundMessagesRepository(db);

async function processSmsJob(job: Job<SmsJobData>): Promise<void> {
  const { to, body, outboundMessageId } = job.data;

  log.info({ event: 'queue.job.started', queue: QUEUE_NAMES.SMS, jobId: job.id, attempt: job.attemptsMade + 1 }, 'Processing SMS job');

  if (!smsProvider.isConfigured) {
    log.warn({ event: 'message.failed', jobId: job.id, reason: 'not_configured' }, 'SMS provider not configured; skipping');
    if (outboundMessageId) {
      await outboundMessagesRepo.markFailed(outboundMessageId, 'NOT_CONFIGURED', 'No SMS provider is configured', job.attemptsMade);
    }
    return;
  }

  try {
    const result = await smsProvider.send({ to, body });
    if (outboundMessageId) {
      await outboundMessagesRepo.markSent(outboundMessageId, result.providerMessageId);
    }
    log.info({ event: 'message.sent', queue: QUEUE_NAMES.SMS, jobId: job.id }, 'SMS sent');
  } catch (err) {
    if (outboundMessageId) {
      await outboundMessagesRepo.incrementRetry(outboundMessageId, job.attemptsMade + 1);
    }
    throw err;
  }
}

export function createSmsWorker(): Worker<SmsJobData> {
  const connection = createBullMqRedisConnection('glamsync-sms-worker');
  const worker = new Worker<SmsJobData>(QUEUE_NAMES.SMS, processSmsJob, {
    connection,
    prefix: QUEUE_PREFIX,
    concurrency: WORKER_CONCURRENCY,
  });

  worker.on('failed', (job, err) => {
    log.error({ event: 'queue.job.failed', queue: QUEUE_NAMES.SMS, jobId: job?.id, err }, 'SMS job failed');
  });

  return worker;
}
