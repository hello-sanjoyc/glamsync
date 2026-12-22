import type { Queue } from 'bullmq';
import { logger } from '../config/logger.js';

const trackedQueues: Queue[] = [];

/**
 * Tracks a Queue instance used to register a recurring job scheduler, so it
 * can be closed cleanly on process shutdown. Registering the scheduler
 * itself (queue.upsertJobScheduler) is a one-time setup call, not an
 * ongoing object, so there is nothing else to track per schedule.
 */
export function trackSchedulerQueue(queue: Queue): void {
  trackedQueues.push(queue);
}

export async function closeAllSchedulers(): Promise<void> {
  logger.info({ count: trackedQueues.length }, 'Closing scheduler queue connections');
  await Promise.all(trackedQueues.map((queue) => queue.close()));
}
