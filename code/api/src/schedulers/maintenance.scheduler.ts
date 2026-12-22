import type { Queue } from 'bullmq';
import { createModuleLogger } from '../config/logger.js';
import { getDataMaintenanceQueue } from '../queues/maintenance.queue.js';

const log = createModuleLogger('maintenance-scheduler');

/**
 * Registers recurring maintenance jobs: outbox recovery (reclaims events
 * stuck in "processing" after a worker crash) every 2 minutes, webhook
 * event retention cleanup daily, and audit log retention cleanup daily.
 * See src/workers/maintenance.worker.ts for the job handlers.
 */
export async function registerMaintenanceScheduler(): Promise<Queue> {
  const queue = getDataMaintenanceQueue();

  await queue.upsertJobScheduler(
    'outbox-recovery',
    { every: 120_000 },
    { name: 'outbox-recovery', data: { task: 'outbox-recovery' } },
  );

  await queue.upsertJobScheduler(
    'webhook-retention-cleanup',
    { pattern: '0 3 * * *' }, // daily at 03:00 server time
    { name: 'webhook-retention-cleanup', data: { task: 'webhook-retention-cleanup' } },
  );

  await queue.upsertJobScheduler(
    'audit-log-retention-cleanup',
    { pattern: '30 3 * * *' }, // daily at 03:30 server time
    { name: 'audit-log-retention-cleanup', data: { task: 'audit-log-retention-cleanup' } },
  );

  log.info({ event: 'scheduler.registered', jobs: 3 }, 'Maintenance schedulers registered');
  return queue;
}
