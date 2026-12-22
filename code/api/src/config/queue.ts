import { env } from './env.js';

export const QUEUE_PREFIX = `${env.REDIS_PREFIX}:queues`;

export const DEFAULT_JOB_OPTIONS = {
  attempts: 1,
  backoff: {
    type: 'exponential' as const,
    delay: env.QUEUE_DEFAULT_BACKOFF_MS,
  },
  removeOnComplete: {
    age: 24 * 60 * 60,
    count: 1000,
  },
  removeOnFail: {
    age: 7 * 24 * 60 * 60,
  },
};

export const EMAIL_JOB_OPTIONS = {
  ...DEFAULT_JOB_OPTIONS,
  attempts: env.QUEUE_EMAIL_ATTEMPTS,
};

export const WORKER_CONCURRENCY = env.QUEUE_WORKER_CONCURRENCY;
