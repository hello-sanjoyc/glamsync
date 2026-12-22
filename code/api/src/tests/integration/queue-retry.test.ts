import { describe, it, expect, afterEach } from 'vitest';
import { Queue, Worker } from 'bullmq';
import { createBullMqRedisConnection } from '../../config/redis.js';
import { QUEUE_PREFIX } from '../../config/queue.js';

describe('BullMQ retry behavior', () => {
  const testQueueName = `test-retry-${Date.now()}`;
  let queue: Queue | undefined;
  let worker: Worker | undefined;

  afterEach(async () => {
    await worker?.close();
    await queue?.close();
  });

  it('retries a failing job up to the configured attempt count, then stops', async () => {
    const connection = createBullMqRedisConnection(`test-retry-conn-${Date.now()}`);
    queue = new Queue(testQueueName, { connection, prefix: QUEUE_PREFIX });

    let attempts = 0;
    const completions: number[] = [];

    worker = new Worker(
      testQueueName,
      async (): Promise<void> => {
        attempts += 1;
        throw new Error('simulated transient failure');
      },
      { connection, prefix: QUEUE_PREFIX, concurrency: 1 },
    );

    const failed = new Promise<void>((resolve) => {
      worker!.on('failed', (job) => {
        completions.push(job?.attemptsMade ?? 0);
        if ((job?.attemptsMade ?? 0) >= 3) resolve();
      });
    });

    await queue.add(
      'always-fails',
      {},
      { attempts: 3, backoff: { type: 'fixed', delay: 50 } },
    );

    await failed;

    expect(attempts).toBe(3);
    expect(completions.at(-1)).toBe(3);
  }, 15000);

  it('does not retry once a job succeeds', async () => {
    const connection = createBullMqRedisConnection(`test-retry-conn2-${Date.now()}`);
    const queueName = `${testQueueName}-success`;
    const successQueue = new Queue(queueName, { connection, prefix: QUEUE_PREFIX });

    let attempts = 0;
    const successWorker = new Worker(
      queueName,
      async () => {
        attempts += 1;
      },
      { connection, prefix: QUEUE_PREFIX, concurrency: 1 },
    );

    const completed = new Promise<void>((resolve) => {
      successWorker.on('completed', () => resolve());
    });

    await successQueue.add('succeeds', {}, { attempts: 5 });
    await completed;

    await new Promise((r) => setTimeout(r, 200)); // allow any erroneous extra attempt to surface
    expect(attempts).toBe(1);

    await successWorker.close();
    await successQueue.close();
  }, 15000);
});
