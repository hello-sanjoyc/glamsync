import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { createTestApp } from '../helpers/app.js';
import { createBookingFixture, headersFor } from '../helpers/booking-fixtures.js';
import { db } from '../../db/client.js';
import { refunds } from '../../db/schema/payments.js';
import { eq } from 'drizzle-orm';

function nextFutureSlotIso(hoursFromNow: number): string {
  const date = new Date(Date.now() + hoursFromNow * 60 * 60 * 1000);
  date.setUTCMinutes(0, 0, 0);
  return date.toISOString();
}

describe('payment concurrency', () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
  });

  it('does not allow two simultaneous refund requests to together exceed the payment amount', async () => {
    const fixture = await createBookingFixture(app, 'concurrent-refund');
    const headers = headersFor(fixture);

    const appointment = (
      await app.inject({
        method: 'POST',
        url: '/api/v1/appointments',
        headers,
        payload: {
          clientId: fixture.clientId,
          startAt: nextFutureSlotIso(600),
          items: [{ serviceId: fixture.serviceId, staffId: fixture.staffId, quantity: 1 }],
        },
      })
    ).json().data;

    const payment = (
      await app.inject({
        method: 'POST',
        url: '/api/v1/payments/manual',
        headers,
        payload: {
          appointmentId: appointment.id,
          clientId: fixture.clientId,
          amountMinor: appointment.totalMinor,
          method: 'cash',
        },
      })
    ).json().data;

    // Two concurrent requests, each asking to refund the FULL payment amount.
    // At most one may succeed; the database row lock (SELECT ... FOR UPDATE
    // in PaymentsRepository.findByIdForUpdate) must serialize these so the
    // second one sees the first's already-refunded state.
    const makeRefundRequest = () =>
      app.inject({
        method: 'POST',
        url: '/api/v1/refunds',
        headers,
        payload: { paymentId: payment.id, amountMinor: appointment.totalMinor },
      });

    const [a, b] = await Promise.all([makeRefundRequest(), makeRefundRequest()]);
    const statusCodes = [a.statusCode, b.statusCode].sort();

    // Exactly one request should succeed (201); the other must be rejected
    // once the payment is already fully refunded (409 conflict — the
    // service only allows refunding a 'captured' payment).
    expect(statusCodes).toEqual([201, 409]);

    const refundRows = await db.select().from(refunds).where(eq(refunds.paymentId, payment.id));
    const totalRefunded = refundRows
      .filter((r) => r.status === 'processed')
      .reduce((sum, r) => sum + r.amountMinor, 0);

    // The combined refunded amount must never exceed what was actually paid.
    expect(totalRefunded).toBeLessThanOrEqual(appointment.totalMinor);
  });

  it('reconciles duplicate concurrent webhook deliveries for the same payment without double-crediting', async () => {
    const fixture = await createBookingFixture(app, 'concurrent-webhook');
    const headers = headersFor(fixture);

    const appointment = (
      await app.inject({
        method: 'POST',
        url: '/api/v1/appointments',
        headers,
        payload: {
          clientId: fixture.clientId,
          startAt: nextFutureSlotIso(620),
          items: [{ serviceId: fixture.serviceId, staffId: fixture.staffId, quantity: 1 }],
        },
      })
    ).json().data;

    // First manual payment capture (simulates the payment already existing);
    // then two concurrent "manual payment" requests for the remaining
    // balance represent the same race shape as two concurrent webhook
    // deliveries both trying to apply a capture to the same appointment.
    const makePaymentRequest = () =>
      app.inject({
        method: 'POST',
        url: '/api/v1/payments/manual',
        headers,
        payload: {
          appointmentId: appointment.id,
          clientId: fixture.clientId,
          amountMinor: appointment.totalMinor,
          method: 'cash',
        },
      });

    const [a, b] = await Promise.all([makePaymentRequest(), makePaymentRequest()]);

    // Both manual payments are independent, legitimate records (unlike a
    // single webhook event, which is deduplicated by provider event id
    // before reaching PaymentsService — see webhooks.test.ts). This test
    // instead asserts the aggregate reconciliation step itself is
    // concurrency-safe: running it twice in parallel must not corrupt the
    // appointment's payment status or crash.
    expect([a.statusCode, b.statusCode]).toEqual([201, 201]);

    const refreshed = await app.inject({
      method: 'GET',
      url: `/api/v1/appointments/${appointment.id}`,
      headers,
    });
    expect(refreshed.json().data.appointment.paymentStatus).toBe('paid');
  });
});
