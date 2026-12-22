import { Pool } from 'pg';
import { env } from './env.js';
import { createModuleLogger } from './logger.js';

const log = createModuleLogger('database');

export const pgPool = new Pool({
  connectionString: env.DATABASE_URL,
  max: env.DATABASE_POOL_MAX,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 5_000,
  statement_timeout: 15_000,
  query_timeout: 15_000,
});

pgPool.on('error', (err) => {
  log.error({ err }, 'Unexpected PostgreSQL pool error');
});

export async function checkDatabaseConnection(timeoutMs = 2000): Promise<boolean> {
  try {
    const client = await pgPool.connect();
    try {
      await Promise.race([
        client.query('SELECT 1'),
        new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), timeoutMs)),
      ]);
      return true;
    } finally {
      client.release();
    }
  } catch (err) {
    log.warn({ err }, 'Database connectivity check failed');
    return false;
  }
}

export async function closeDatabasePool(): Promise<void> {
  await pgPool.end();
}
