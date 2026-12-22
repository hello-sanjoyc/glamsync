import type { Worker } from 'bullmq';
import { logger } from '../config/logger.js';

const activeWorkers: Worker[] = [];

export function registerWorker(worker: Worker): void {
  activeWorkers.push(worker);
}

export async function closeAllWorkers(): Promise<void> {
  logger.info({ count: activeWorkers.length }, 'Closing workers gracefully');
  await Promise.all(activeWorkers.map((worker) => worker.close()));
}
