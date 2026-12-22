import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { createTestApp } from '../helpers/app.js';
import { createBookingFixture, headersFor } from '../helpers/booking-fixtures.js';

function nextFutureSlotIso(hoursFromNow: number): string {
  const date = new Date(Date.now() + hoursFromNow * 60 * 60 * 1000);
  date.setUTCMinutes(0, 0, 0);
  return date.toISOString();
}

async function createAppointment(app: FastifyInstance, fixture: Awaited<ReturnType<typeof createBookingFixture>>, hoursFromNow: number) {
  const response = await app.inject({
    method: 'POST',
    url: '/api/v1/appointments',
    headers: headersFor(fixture),
    payload: {
      clientId: fixture.clientId,
      startAt: nextFutureSlotIso(hoursFromNow),
      items: [{ serviceId: fixture.serviceId, staffId: fixture.staffId, quantity: 1 }],
    },
  });
  return response.json().data;
}

describe('payments integration', () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
  });

  it('records a manual payment and reconciles the appointment payment status to paid', async () => {
    const fixture = await createBookingFixture(app, 'manual-pay');
    const appointment = await createAppointment(app, fixture, 400);

    const payment = await app.inject({
      method: 'POST',
      url: '/api/v1/payments/manual',
      headers: headersFor(fixture),
      payload: {
        appointmentId: appointment.id,
        clientId: fixture.clientId,
        amountMinor: appointment.totalMinor,
        method: 'cash',
      },
    });

    expect(payment.statusCode).toBe(201);
    expect(payment.json().data.status).toBe('captured');

    const refreshed = await app.inject({
      method: 'GET',
      url: `/api/v1/appointments/${appointment.id}`,
      headers: headersFor(fixture),
    });
    expect(refreshed.json().data.appointment.paymentStatus).toBe('paid');
  });

  it('marks the appointment as partially_paid for a partial manual payment', async () => {
    const fixture = await createBookingFixture(app, 'partial-pay');
    const appointment = await createAppointment(app, fixture, 410);

    await app.inject({
      method: 'POST',
      url: '/api/v1/payments/manual',
      headers: headersFor(fixture),
      payload: {
        appointmentId: appointment.id,
        clientId: fixture.clientId,
        amountMinor: Math.floor(appointment.totalMinor / 2),
        method: 'upi',
      },
    });

    const refreshed = await app.inject({
      method: 'GET',
      url: `/api/v1/appointments/${appointment.id}`,
      headers: headersFor(fixture),
    });
    expect(refreshed.json().data.appointment.paymentStatus).toBe('partially_paid');
  });

  it('refunds a manual payment and updates payment and appointment status', async () => {
    const fixture = await createBookingFixture(app, 'refund-pay');
    const appointment = await createAppointment(app, fixture, 420);

    const payment = await app.inject({
      method: 'POST',
      url: '/api/v1/payments/manual',
      headers: headersFor(fixture),
      payload: {
        appointmentId: appointment.id,
        clientId: fixture.clientId,
        amountMinor: appointment.totalMinor,
        method: 'card',
      },
    });
    const paymentId = payment.json().data.id;

    const refund = await app.inject({
      method: 'POST',
      url: '/api/v1/refunds',
      headers: headersFor(fixture),
      payload: { paymentId, reason: 'Client requested refund' },
    });
    expect(refund.statusCode).toBe(201);

    const refreshedAppointment = await app.inject({
      method: 'GET',
      url: `/api/v1/appointments/${appointment.id}`,
      headers: headersFor(fixture),
    });
    expect(refreshedAppointment.json().data.appointment.paymentStatus).toBe('unpaid');
  });

  it('rejects a refund larger than the payment amount', async () => {
    const fixture = await createBookingFixture(app, 'overrefund-pay');
    const appointment = await createAppointment(app, fixture, 430);

    const payment = await app.inject({
      method: 'POST',
      url: '/api/v1/payments/manual',
      headers: headersFor(fixture),
      payload: {
        appointmentId: appointment.id,
        clientId: fixture.clientId,
        amountMinor: appointment.totalMinor,
        method: 'cash',
      },
    });
    const paymentId = payment.json().data.id;

    const refund = await app.inject({
      method: 'POST',
      url: '/api/v1/refunds',
      headers: headersFor(fixture),
      payload: { paymentId, amountMinor: appointment.totalMinor * 2 },
    });

    expect(refund.statusCode).toBe(400);
    expect(refund.json().error.code).toBe('REFUND_EXCEEDS_PAYMENT');
  });

  it('denies access to another business\'s payment', async () => {
    const owner = await createBookingFixture(app, 'payment-owner');
    const intruder = await createBookingFixture(app, 'payment-intruder');
    const appointment = await createAppointment(app, owner, 440);

    const payment = await app.inject({
      method: 'POST',
      url: '/api/v1/payments/manual',
      headers: headersFor(owner),
      payload: { appointmentId: appointment.id, clientId: owner.clientId, amountMinor: appointment.totalMinor, method: 'cash' },
    });
    const paymentId = payment.json().data.id;

    const crossRead = await app.inject({
      method: 'GET',
      url: `/api/v1/payments/${paymentId}`,
      headers: { authorization: `Bearer ${intruder.accessToken}`, 'x-business-id': owner.businessId },
    });
    expect(crossRead.statusCode).toBe(403);
  });
});
