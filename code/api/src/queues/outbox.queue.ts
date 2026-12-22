import { getQueue } from './queue-client.js';
import { QUEUE_NAMES } from './queue-names.js';

/**
 * The outbox-dispatch queue carries a single recurring "tick" job (added by
 * the scheduler via a BullMQ Job Scheduler) that triggers one dispatch
 * cycle — see src/workers/outbox.worker.ts. Individual outbox events are
 * claimed directly from the database in batches (OutboxRepository.claimBatch
 * using SELECT ... FOR UPDATE SKIP LOCKED), not enqueued one-by-one, so this
 * queue intentionally has no per-event enqueue helper.
 */
export function getOutboxDispatchQueue() {
  return getQueue(QUEUE_NAMES.OUTBOX_DISPATCH);
}
