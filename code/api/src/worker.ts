import { logger } from './config/logger.js';
import { closeDatabasePool } from './config/database.js';
import { closeRedisClient } from './config/redis.js';
import { registerWorker, closeAllWorkers } from './workers/registry.js';
import { createEmailWorker } from './workers/email.worker.js';
import { createWhatsappWorker } from './workers/whatsapp.worker.js';
import { createSmsWorker } from './workers/sms.worker.js';
import { createReminderWorker } from './workers/reminder.worker.js';
import { createWebhookWorker } from './workers/webhook.worker.js';
import { createOutboxWorker } from './workers/outbox.worker.js';
import { createMaintenanceWorker } from './workers/maintenance.worker.js';

/**
 * Standalone BullMQ worker process. The marketing-campaigns queue worker is
 * registered in Phase 9 once the campaign sending logic exists.
 */
async function main(): Promise<void> {
  logger.info('GlamSync worker process starting');

  registerWorker(createEmailWorker());
  registerWorker(createWhatsappWorker());
  registerWorker(createSmsWorker());
  registerWorker(createReminderWorker());
  registerWorker(createWebhookWorker());
  registerWorker(createOutboxWorker());
  registerWorker(createMaintenanceWorker());

  logger.info('GlamSync worker process ready — email, whatsapp, sms, reminders, webhooks, outbox, maintenance queues active');

  const shutdown = async (signal: string): Promise<void> => {
    logger.info({ signal }, 'Shutting down worker process');
    try {
      await closeAllWorkers();
      await closeDatabasePool();
      await closeRedisClient();
      logger.info('Worker process shutdown complete');
      process.exit(0);
    } catch (err) {
      logger.error({ err }, 'Error during worker shutdown');
      process.exit(1);
    }
  };

  process.on('SIGTERM', () => void shutdown('SIGTERM'));
  process.on('SIGINT', () => void shutdown('SIGINT'));
}

void main();
