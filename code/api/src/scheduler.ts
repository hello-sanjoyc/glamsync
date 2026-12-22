import { logger } from './config/logger.js';
import { closeDatabasePool } from './config/database.js';
import { closeRedisClient } from './config/redis.js';
import { closeAllSchedulers, trackSchedulerQueue } from './schedulers/scheduler-registry.js';
import { registerOutboxScheduler } from './schedulers/outbox.scheduler.js';
import { registerMaintenanceScheduler } from './schedulers/maintenance.scheduler.js';
import { registerAppointmentReminderScheduler } from './schedulers/appointment-reminders.scheduler.js';

/**
 * Standalone scheduler process using BullMQ Job Schedulers for recurring
 * jobs. Runs as a single dedicated process to avoid duplicate cron
 * registration across API instances — registering the same jobSchedulerId
 * twice is an idempotent upsert, but running the registration logic in
 * every web server worker would still be wasteful and racy at startup.
 * Subscription maintenance scheduling is added in Phase 10.
 */
async function main(): Promise<void> {
  logger.info('GlamSync scheduler process starting');

  trackSchedulerQueue(await registerOutboxScheduler());
  trackSchedulerQueue(await registerMaintenanceScheduler());
  trackSchedulerQueue(await registerAppointmentReminderScheduler());

  logger.info('GlamSync scheduler process ready — outbox, maintenance, and reminder schedulers registered');

  const shutdown = async (signal: string): Promise<void> => {
    logger.info({ signal }, 'Shutting down scheduler process');
    try {
      await closeAllSchedulers();
      await closeDatabasePool();
      await closeRedisClient();
      logger.info('Scheduler process shutdown complete');
      process.exit(0);
    } catch (err) {
      logger.error({ err }, 'Error during scheduler shutdown');
      process.exit(1);
    }
  };

  process.on('SIGTERM', () => void shutdown('SIGTERM'));
  process.on('SIGINT', () => void shutdown('SIGINT'));
}

void main();
