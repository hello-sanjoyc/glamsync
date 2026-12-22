import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { createHmac } from 'node:crypto';
import { eq, and } from 'drizzle-orm';
import type { FastifyInstance } from 'fastify';
import { createTestApp } from '../helpers/app.js';
import { env } from '../../config/env.js';
import { db } from '../../db/client.js';
import { webhookEvents } from '../../db/schema/webhook-events.js';

function signPayload(payload: object): { body: string; signature: string } {
  const body = JSON.stringify(payload);
  const signature = createHmac('sha256', env.RAZORPAY_WEBHOOK_SECRET).update(body).digest('hex');
  return { body, signature };
}

describe('security: Razorpay webhook handling', () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
  });

  it('rejects a webhook with an invalid signature', async () => {
    const { body } = signPayload({
      event: 'payment.captured',
      payload: { payment: { entity: { id: 'pay_test1', order_id: null, amount: 1000, currency: 'INR', status: 'captured' } } },
    });

    const response = await app.inject({
      method: 'POST',
      url: '/api/v1/webhooks/razorpay',
      headers: { 'content-type': 'application/json', 'x-razorpay-signature': 'deadbeef'.repeat(8) },
      payload: body,
    });

    expect(response.statusCode).toBe(401);
    expect(response.json().error.code).toBe('WEBHOOK_SIGNATURE_INVALID');
  });

  it('rejects a webhook with no signature header', async () => {
    const { body } = signPayload({ event: 'payment.captured', payload: {} });

    const response = await app.inject({
      method: 'POST',
      url: '/api/v1/webhooks/razorpay',
      headers: { 'content-type': 'application/json' },
      payload: body,
    });

    expect(response.statusCode).toBe(401);
    expect(response.json().error.code).toBe('WEBHOOK_SIGNATURE_INVALID');
  });

  it(
    'accepts a correctly signed webhook and deduplicates a replayed delivery',
    async () => {
      const eventId = `pay_dedupe_${Date.now()}`;
      const { body, signature } = signPayload({
        event: 'payment.failed',
        payload: {
          payment: { entity: { id: eventId, order_id: null, amount: 1000, currency: 'INR', status: 'failed' } },
        },
      });

      const first = await app.inject({
        method: 'POST',
        url: '/api/v1/webhooks/razorpay',
        headers: { 'content-type': 'application/json', 'x-razorpay-signature': signature },
        payload: body,
      });
      expect(first.statusCode).toBe(200);

      const replay = await app.inject({
        method: 'POST',
        url: '/api/v1/webhooks/razorpay',
        headers: { 'content-type': 'application/json', 'x-razorpay-signature': signature },
        payload: body,
      });
      expect(replay.statusCode).toBe(200);

      // The replayed delivery must not create a second row — duplicate
      // webhook deliveries are deduplicated by (provider, providerEventId).
      const rows = await db
        .select()
        .from(webhookEvents)
        .where(and(eq(webhookEvents.provider, 'razorpay'), eq(webhookEvents.providerEventId, `payment.failed:${eventId}`)));
      expect(rows).toHaveLength(1);
    },
  );
});
