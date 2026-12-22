import { Worker, type Job } from 'bullmq';
import { lte } from 'drizzle-orm';
import { createBullMqRedisConnection } from '../config/redis.js';
import { QUEUE_NAMES } from '../queues/queue-names.js';
import { QUEUE_PREFIX } from '../config/queue.js';
import { createModuleLogger } from '../config/logger.js';
import { db } from '../db/client.js';
import { webhookEvents } from '../db/schema/webhook-events.js';
import { auditLogs } from '../db/schema/audit-logs.js';
import { reclaimStuckOutboxEvents, runOutboxDispatchCycle } from '../modules/_shared/outbox/outbox-dispatcher.js';

const log = createModuleLogger('maintenance-worker');

const WEBHOOK_EVENT_RETENTION_DAYS = 90;
const AUDIT_LOG_RETENTION_DAYS = 365;

interface MaintenanceJobData {
  task: 'outbox-recovery' | 'webhook-retention-cleanup' | 'audit-log-retention-cleanup';
}

async function processMaintenanceJob(job: Job<MaintenanceJobData>): Promise<void> {
  switch (job.data.task) {
    case 'outbox-recovery': {
      const reclaimed = await reclaimStuckOutboxEvents();
      if (reclaimed > 0) {
        log.warn({ event: 'outbox.recovery.reclaimed', count: reclaimed }, 'Reclaimed stuck outbox events');
        await runOutboxDispatchCycle();
      }
      return;
    }
    case 'webhook-retention-cleanup': {
      const cutoff = new Date(Date.now() - WEBHOOK_EVENT_RETENTION_DAYS * 24 * 60 * 60 * 1000);
      const deleted = await db.delete(webhookEvents).where(lte(webhookEvents.createdAt, cutoff)).returning({ id: webhookEvents.id });
      if (deleted.length > 0) {
        log.info({ event: 'maintenance.webhook_cleanup', deleted: deleted.length }, 'Deleted old webhook events');
      }
      return;
    }
    case 'audit-log-retention-cleanup': {
      const cutoff = new Date(Date.now() - AUDIT_LOG_RETENTION_DAYS * 24 * 60 * 60 * 1000);
      const deleted = await db.delete(auditLogs).where(lte(auditLogs.createdAt, cutoff)).returning({ id: auditLogs.id });
      if (deleted.length > 0) {
        log.info({ event: 'maintenance.audit_log_cleanup', deleted: deleted.length }, 'Deleted old audit logs');
      }
      return;
    }
  }
}

export function createMaintenanceWorker(): Worker<MaintenanceJobData> {
  const connection = createBullMqRedisConnection('glamsync-maintenance-worker');
  const worker = new Worker<MaintenanceJobData>(QUEUE_NAMES.DATA_MAINTENANCE, processMaintenanceJob, {
    connection,
    prefix: QUEUE_PREFIX,
    concurrency: 1,
  });

  worker.on('failed', (job, err) => {
    log.error({ event: 'queue.job.failed', queue: QUEUE_NAMES.DATA_MAINTENANCE, jobId: job?.id, err }, 'Maintenance job failed');
  });

  return worker;
}
