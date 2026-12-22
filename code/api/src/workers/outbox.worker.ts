import { Worker, type Job } from 'bullmq';
import { createBullMqRedisConnection } from '../config/redis.js';
import { QUEUE_NAMES } from '../queues/queue-names.js';
import { QUEUE_PREFIX } from '../config/queue.js';
import { createModuleLogger } from '../config/logger.js';
import { runOutboxDispatchCycle } from '../modules/_shared/outbox/outbox-dispatcher.js';

const log = createModuleLogger('outbox-worker');

async function processTick(job: Job): Promise<void> {
  const processed = await runOutboxDispatchCycle(20);
  if (processed > 0) {
    log.info({ event: 'outbox.dispatch.cycle', jobId: job.id, processed }, 'Outbox dispatch cycle completed');
  }
}

export function createOutboxWorker(): Worker {
  const connection = createBullMqRedisConnection('glamsync-outbox-worker');
  // Single-concurrency: dispatch cycles already claim a batch internally,
  // so overlapping ticks would just contend on the same SKIP LOCKED rows.
  const worker = new Worker(QUEUE_NAMES.OUTBOX_DISPATCH, processTick, {
    connection,
    prefix: QUEUE_PREFIX,
    concurrency: 1,
  });

  worker.on('failed', (job, err) => {
    log.error({ event: 'queue.job.failed', queue: QUEUE_NAMES.OUTBOX_DISPATCH, jobId: job?.id, err }, 'Outbox dispatch tick failed');
  });

  return worker;
}
