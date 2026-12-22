import { Queue, type QueueOptions } from 'bullmq';
import { createBullMqRedisConnection } from '../config/redis.js';
import { QUEUE_PREFIX } from '../config/queue.js';
import type { QueueName } from './queue-names.js';

const connection = createBullMqRedisConnection('glamsync-queue-client');

const queueCache = new Map<QueueName, Queue>();

const baseOptions: Omit<QueueOptions, 'connection'> = {
  prefix: QUEUE_PREFIX,
};

export function getQueue(name: QueueName): Queue {
  const existing = queueCache.get(name);
  if (existing) return existing;

  const queue = new Queue(name, { ...baseOptions, connection });
  queueCache.set(name, queue);
  return queue;
}

export async function closeAllQueues(): Promise<void> {
  await Promise.all([...queueCache.values()].map((q) => q.close()));
  await connection.quit();
}
