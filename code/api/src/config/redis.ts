import { Redis, type RedisOptions } from 'ioredis';
import { env } from './env.js';
import { createModuleLogger } from './logger.js';

const log = createModuleLogger('redis');

const sharedOptions: RedisOptions = {
  maxRetriesPerRequest: 3,
  enableReadyCheck: true,
  lazyConnect: false,
  ...(env.REDIS_TLS ? { tls: { servername: env.REDIS_HOST } } : {}),
};

export function createRedisClient(name: string): Redis {
  const client = new Redis(env.REDIS_URL, {
    ...sharedOptions,
    keyPrefix: `${env.REDIS_PREFIX}:`,
    connectionName: name,
  });

  client.on('error', (err: Error) => {
    log.warn({ err, client: name }, 'Redis client error');
  });

  client.on('connect', () => {
    log.info({ client: name }, 'Redis client connected');
  });

  return client;
}

// BullMQ requires a connection WITHOUT a keyPrefix applied the same way as app cache clients;
// it manages its own key namespacing internally via the `prefix` queue option.
export function createBullMqRedisConnection(name: string): Redis {
  const client = new Redis(env.REDIS_URL, {
    ...sharedOptions,
    maxRetriesPerRequest: null,
    connectionName: name,
  });

  client.on('error', (err: Error) => {
    log.warn({ err, client: name }, 'BullMQ Redis connection error');
  });

  return client;
}

export const redis = createRedisClient('glamsync-cache');

export async function checkRedisConnection(timeoutMs = 2000): Promise<boolean> {
  try {
    const result = await Promise.race([
      redis.ping(),
      new Promise<never>((_, reject) => setTimeout(() => reject(new Error('timeout')), timeoutMs)),
    ]);
    return result === 'PONG';
  } catch (err) {
    log.warn({ err }, 'Redis connectivity check failed');
    return false;
  }
}

export async function closeRedisClient(): Promise<void> {
  await redis.quit();
}
