import { Worker, type Job } from 'bullmq';
import { createBullMqRedisConnection } from '../config/redis.js';
import { QUEUE_NAMES } from '../queues/queue-names.js';
import { QUEUE_PREFIX, WORKER_CONCURRENCY } from '../config/queue.js';
import { createModuleLogger } from '../config/logger.js';
import { SmtpProvider } from '../providers/email/smtp.provider.js';
import { renderEmailTemplate } from '../providers/email/templates/render.js';
import { EmailDeliveryError } from '../providers/email/email.provider.js';
import { OutboundMessagesRepository } from '../modules/marketing/outbound-messages.repository.js';
import { db } from '../db/client.js';
import type { EmailJobData } from '../queues/email.queue.js';

const log = createModuleLogger('email-worker');
const smtpProvider = new SmtpProvider();
const outboundMessagesRepo = new OutboundMessagesRepository(db);

async function processEmailJob(job: Job<EmailJobData>): Promise<void> {
  const { to, templateCode, variables, outboundMessageId, correlationId } = job.data;
  const startedAt = Date.now();
  const jobLog = log.child({ jobId: job.id, correlationId });

  jobLog.info({ event: 'queue.job.started', queue: QUEUE_NAMES.EMAIL, attempt: job.attemptsMade + 1 }, 'Processing email job');

  if (!smtpProvider.isConfigured) {
    jobLog.warn({ event: 'message.failed', reason: 'smtp_not_configured' }, 'SMTP not configured; skipping');
    if (outboundMessageId) {
      await outboundMessagesRepo.markFailed(outboundMessageId, 'NOT_CONFIGURED', 'SMTP is not configured', job.attemptsMade);
    }
    return; // non-retryable: configuration will not change mid-flight
  }

  const rendered = renderEmailTemplate(templateCode, variables);

  try {
    const result = await smtpProvider.send({ to, subject: rendered.subject, html: rendered.html, text: rendered.text });

    if (outboundMessageId) {
      await outboundMessagesRepo.markSent(outboundMessageId, result.providerMessageId);
    }

    jobLog.info(
      { event: 'message.sent', queue: QUEUE_NAMES.EMAIL, durationMs: Date.now() - startedAt },
      'Email sent successfully',
    );
  } catch (err) {
    if (err instanceof EmailDeliveryError && !err.retryable) {
      jobLog.warn({ event: 'message.failed', reason: 'permanent' }, 'Permanent email failure, not retrying');
      if (outboundMessageId) {
        await outboundMessagesRepo.markFailed(outboundMessageId, 'PERMANENT', err.message, job.attemptsMade);
      }
      return; // swallow — do not let BullMQ retry a permanent failure
    }

    if (outboundMessageId) {
      await outboundMessagesRepo.incrementRetry(outboundMessageId, job.attemptsMade + 1);
    }
    jobLog.warn(
      { event: 'queue.job.failed', queue: QUEUE_NAMES.EMAIL, attempt: job.attemptsMade + 1 },
      'Transient email failure, will retry',
    );
    throw err; // rethrow so BullMQ applies backoff and retries (up to QUEUE_EMAIL_ATTEMPTS total)
  }
}

export function createEmailWorker(): Worker<EmailJobData> {
  const connection = createBullMqRedisConnection('glamsync-email-worker');
  const worker = new Worker<EmailJobData>(QUEUE_NAMES.EMAIL, processEmailJob, {
    connection,
    prefix: QUEUE_PREFIX,
    concurrency: WORKER_CONCURRENCY,
  });

  worker.on('failed', (job, err) => {
    log.error(
      { event: 'queue.job.failed', queue: QUEUE_NAMES.EMAIL, jobId: job?.id, err, finalAttempt: (job?.attemptsMade ?? 0) >= (job?.opts.attempts ?? 1) },
      'Email job failed',
    );
  });

  return worker;
}
