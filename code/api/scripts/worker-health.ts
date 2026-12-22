import 'dotenv/config';
import { checkRedisConnection } from '../src/config/redis.js';
import { checkDatabaseConnection } from '../src/config/database.js';

/**
 * Standalone health probe for the worker process, intended for use by
 * PM2/Docker/Kubernetes liveness checks since BullMQ workers do not expose
 * an HTTP port of their own.
 */
async function main(): Promise<void> {
  const [redisOk, databaseOk] = await Promise.all([
    checkRedisConnection(2000),
    checkDatabaseConnection(2000),
  ]);

  if (redisOk && databaseOk) {
    // eslint-disable-next-line no-console
    console.log('healthy');
    process.exit(0);
  }

  // eslint-disable-next-line no-console
  console.error('unhealthy', { redisOk, databaseOk });
  process.exit(1);
}

void main();
