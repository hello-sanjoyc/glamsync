import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { createTestApp } from '../helpers/app.js';
import { createBookingFixture, headersFor } from '../helpers/booking-fixtures.js';

describe('security: appointment and booking cross-tenant isolation', () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
  });

  it('denies reading an appointment that belongs to a different business', async () => {
    const owner = await createBookingFixture(app, 'appt-owner');
    const intruder = await createBookingFixture(app, 'appt-intruder');

    const startAt = new Date(Date.now() + 240 * 60 * 60 * 1000);
    startAt.setUTCMinutes(0, 0, 0);

    const created = await app.inject({
      method: 'POST',
      url: '/api/v1/appointments',
      headers: headersFor(owner),
      payload: {
        clientId: owner.clientId,
        startAt: startAt.toISOString(),
        items: [{ serviceId: owner.serviceId, staffId: owner.staffId, quantity: 1 }],
      },
    });
    const appointmentId = created.json().data.id;

    const crossRead = await app.inject({
      method: 'GET',
      url: `/api/v1/appointments/${appointmentId}`,
      headers: { authorization: `Bearer ${intruder.accessToken}`, 'x-business-id': owner.businessId },
    });

    expect(crossRead.statusCode).toBe(403);
    expect(crossRead.json().error.code).toBe('BUSINESS_ACCESS_DENIED');
  });

  it("does not leak another business's appointment when queried under the intruder's own business context", async () => {
    const owner = await createBookingFixture(app, 'appt-owner2');
    const intruder = await createBookingFixture(app, 'appt-intruder2');

    const startAt = new Date(Date.now() + 260 * 60 * 60 * 1000);
    startAt.setUTCMinutes(0, 0, 0);

    const created = await app.inject({
      method: 'POST',
      url: '/api/v1/appointments',
      headers: headersFor(owner),
      payload: {
        clientId: owner.clientId,
        startAt: startAt.toISOString(),
        items: [{ serviceId: owner.serviceId, staffId: owner.staffId, quantity: 1 }],
      },
    });
    const appointmentId = created.json().data.id;

    const crossRead = await app.inject({
      method: 'GET',
      url: `/api/v1/appointments/${appointmentId}`,
      headers: headersFor(intruder),
    });

    expect(crossRead.statusCode).toBe(404);
    expect(crossRead.json().error.code).toBe('APPOINTMENT_NOT_FOUND');
  });

  it('rejects a forged public booking management token for cancellation', async () => {
    const fixture = await createBookingFixture(app, 'public-forge');

    const slug = (await app.inject({ method: 'GET', url: '/api/v1/me/businesses', headers: headersFor(fixture) }))
      .json().data[0].businessSlug;

    const startAt = new Date(Date.now() + 280 * 60 * 60 * 1000);
    startAt.setUTCMinutes(0, 0, 0);

    const booking = await app.inject({
      method: 'POST',
      url: `/api/v1/public/businesses/${slug}/appointments`,
      payload: {
        client: { fullName: 'Public Customer', phone: `+1444${Math.floor(Math.random() * 1_000_0000)}` },
        startAt: startAt.toISOString(),
        staffId: fixture.staffId,
        serviceId: fixture.serviceId,
      },
    });
    expect(booking.statusCode).toBe(201);
    const { reference } = booking.json().data;

    const forgedCancel = await app.inject({
      method: 'POST',
      url: `/api/v1/public/bookings/${reference}/cancel`,
      payload: { token: 'totally-forged-token-value' },
    });

    expect(forgedCancel.statusCode).toBe(401);
    expect(forgedCancel.json().error.code).toBe('INVALID_BOOKING_TOKEN');
  });

  it('allows cancellation with the correct public booking management token', async () => {
    const fixture = await createBookingFixture(app, 'public-valid');

    const slug = (await app.inject({ method: 'GET', url: '/api/v1/me/businesses', headers: headersFor(fixture) }))
      .json().data[0].businessSlug;

    const startAt = new Date(Date.now() + 300 * 60 * 60 * 1000);
    startAt.setUTCMinutes(0, 0, 0);

    const booking = await app.inject({
      method: 'POST',
      url: `/api/v1/public/businesses/${slug}/appointments`,
      payload: {
        client: { fullName: 'Public Customer 2', phone: `+1444${Math.floor(Math.random() * 1_000_0000)}` },
        startAt: startAt.toISOString(),
        staffId: fixture.staffId,
        serviceId: fixture.serviceId,
      },
    });
    const { reference, managementToken } = booking.json().data;

    const cancel = await app.inject({
      method: 'POST',
      url: `/api/v1/public/bookings/${reference}/cancel`,
      payload: { token: managementToken },
    });

    expect(cancel.statusCode).toBe(200);
    expect(cancel.json().data.status).toBe('cancelled');
  });
});
