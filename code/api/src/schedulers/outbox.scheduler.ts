import type { Queue } from 'bullmq';
import { createModuleLogger } from '../config/logger.js';
import { getOutboxDispatchQueue } from '../queues/outbox.queue.js';

const log = createModuleLogger('outbox-scheduler');

/**
 * Registers a recurring "tick" every 10s that triggers a dispatch cycle
 * (src/workers/outbox.worker.ts) — the periodic-reconciliation fallback
 * that keeps outbox events flowing even if an event-triggered enqueue
 * signal was ever missed (e.g. after a dispatcher restart).
 */
export async function registerOutboxScheduler(): Promise<Queue> {
  const queue = getOutboxDispatchQueue();

  await queue.upsertJobScheduler('outbox-dispatch-tick', { every: 10_000 }, { name: 'dispatch-tick', data: {} });

  log.info({ event: 'scheduler.registered', job: 'outbox-dispatch-tick' }, 'Outbox dispatch tick scheduler registered');
  return queue;
}
