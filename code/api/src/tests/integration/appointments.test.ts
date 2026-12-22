import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { createTestApp } from '../helpers/app.js';
import { createBookingFixture, headersFor } from '../helpers/booking-fixtures.js';

function nextFutureSlotIso(hoursFromNow: number): string {
  const date = new Date(Date.now() + hoursFromNow * 60 * 60 * 1000);
  date.setUTCMinutes(0, 0, 0);
  return date.toISOString();
}

describe('appointments integration', () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
  });

  it('creates an appointment with server-computed pricing and staff assignment', async () => {
    const fixture = await createBookingFixture(app, 'create-appt');
    const startAt = nextFutureSlotIso(48);

    const response = await app.inject({
      method: 'POST',
      url: '/api/v1/appointments',
      headers: headersFor(fixture),
      payload: {
        clientId: fixture.clientId,
        startAt,
        items: [{ serviceId: fixture.serviceId, staffId: fixture.staffId, quantity: 1 }],
      },
    });

    expect(response.statusCode).toBe(201);
    const appointment = response.json().data;
    expect(appointment.status).toBe('pending');
    expect(appointment.totalMinor).toBe(50000);
    expect(appointment.currency).toBe('INR');
  });

  it('rejects booking a slot outside staff working hours', async () => {
    const fixture = await createBookingFixture(app, 'outside-hours');
    const headers = headersFor(fixture);

    // Replace the wide-open working hours with a narrow 09:00-10:00 window only on Mondays.
    await app.inject({
      method: 'PUT',
      url: `/api/v1/staff/${fixture.staffId}/working-hours`,
      headers,
      payload: { workingHours: [{ weekday: 1, startLocalTime: '09:00', endLocalTime: '10:00' }] },
    });

    // Pick a definitely-outside-hours instant: next Tuesday at 09:00 UTC is never within a Monday 09:00-10:00 IST window.
    const now = new Date();
    const daysUntilTuesday = (2 - now.getUTCDay() + 7) % 7 || 7;
    const tuesday = new Date(now.getTime() + daysUntilTuesday * 24 * 60 * 60 * 1000);
    tuesday.setUTCHours(9, 0, 0, 0);

    const response = await app.inject({
      method: 'POST',
      url: '/api/v1/appointments',
      headers,
      payload: {
        clientId: fixture.clientId,
        startAt: tuesday.toISOString(),
        items: [{ serviceId: fixture.serviceId, staffId: fixture.staffId, quantity: 1 }],
      },
    });

    expect(response.statusCode).toBe(400);
    expect(response.json().error.code).toBe('OUTSIDE_BUSINESS_HOURS');
  });

  it('prevents double-booking the same staff member for an overlapping slot', async () => {
    const fixture = await createBookingFixture(app, 'double-book');
    const headers = headersFor(fixture);
    const startAt = nextFutureSlotIso(72);

    const first = await app.inject({
      method: 'POST',
      url: '/api/v1/appointments',
      headers,
      payload: {
        clientId: fixture.clientId,
        startAt,
        items: [{ serviceId: fixture.serviceId, staffId: fixture.staffId, quantity: 1 }],
      },
    });
    expect(first.statusCode).toBe(201);

    const second = await app.inject({
      method: 'POST',
      url: '/api/v1/appointments',
      headers,
      payload: {
        clientId: fixture.clientId,
        startAt, // identical slot
        items: [{ serviceId: fixture.serviceId, staffId: fixture.staffId, quantity: 1 }],
      },
    });

    expect(second.statusCode).toBe(409);
    expect(second.json().error.code).toBe('APPOINTMENT_SLOT_UNAVAILABLE');
  });

  it('prevents double-booking under true concurrency (simultaneous requests for the same slot)', async () => {
    const fixture = await createBookingFixture(app, 'concurrent-book');
    const headers = headersFor(fixture);
    const startAt = nextFutureSlotIso(96);

    const makeRequest = () =>
      app.inject({
        method: 'POST',
        url: '/api/v1/appointments',
        headers,
        payload: {
          clientId: fixture.clientId,
          startAt,
          items: [{ serviceId: fixture.serviceId, staffId: fixture.staffId, quantity: 1 }],
        },
      });

    const [a, b] = await Promise.all([makeRequest(), makeRequest()]);
    const statusCodes = [a.statusCode, b.statusCode].sort();

    // Exactly one of the two concurrent requests must succeed; the other
    // must be rejected as a slot conflict. The database exclusion
    // constraint is what guarantees this under genuine concurrency.
    expect(statusCodes).toEqual([201, 409]);
  });

  it('transitions appointment status through the lifecycle correctly', async () => {
    const fixture = await createBookingFixture(app, 'lifecycle');
    const headers = headersFor(fixture);
    const startAt = nextFutureSlotIso(120);

    const created = await app.inject({
      method: 'POST',
      url: '/api/v1/appointments',
      headers,
      payload: {
        clientId: fixture.clientId,
        startAt,
        items: [{ serviceId: fixture.serviceId, staffId: fixture.staffId, quantity: 1 }],
      },
    });
    const appointmentId = created.json().data.id;

    const confirm = await app.inject({
      method: 'POST',
      url: `/api/v1/appointments/${appointmentId}/confirm`,
      headers,
    });
    expect(confirm.statusCode).toBe(200);
    expect(confirm.json().data.status).toBe('confirmed');

    // Completing directly from "confirmed" (skipping checked_in/in_progress) must be rejected.
    const invalidSkip = await app.inject({
      method: 'POST',
      url: `/api/v1/appointments/${appointmentId}/complete`,
      headers,
    });
    expect(invalidSkip.statusCode).toBe(409);

    const cancel = await app.inject({
      method: 'POST',
      url: `/api/v1/appointments/${appointmentId}/cancel`,
      headers,
      payload: { reason: 'Client requested cancellation' },
    });
    expect(cancel.statusCode).toBe(200);
    expect(cancel.json().data.status).toBe('cancelled');
  });

  it('frees up the slot for rebooking after cancellation', async () => {
    const fixture = await createBookingFixture(app, 'cancel-rebook');
    const headers = headersFor(fixture);
    const startAt = nextFutureSlotIso(144);

    const created = await app.inject({
      method: 'POST',
      url: '/api/v1/appointments',
      headers,
      payload: {
        clientId: fixture.clientId,
        startAt,
        items: [{ serviceId: fixture.serviceId, staffId: fixture.staffId, quantity: 1 }],
      },
    });
    const appointmentId = created.json().data.id;

    const cancelResponse = await app.inject({
      method: 'POST',
      url: `/api/v1/appointments/${appointmentId}/cancel`,
      headers,
    });
    expect(cancelResponse.statusCode).toBe(200);

    const rebook = await app.inject({
      method: 'POST',
      url: '/api/v1/appointments',
      headers,
      payload: {
        clientId: fixture.clientId,
        startAt, // same slot, now free since the prior booking was cancelled
        items: [{ serviceId: fixture.serviceId, staffId: fixture.staffId, quantity: 1 }],
      },
    });
    expect(rebook.statusCode).toBe(201);
  });

  it('reschedules a pending appointment to a new time', async () => {
    const fixture = await createBookingFixture(app, 'reschedule');
    const headers = headersFor(fixture);
    const startAt = nextFutureSlotIso(168);
    const newStartAt = nextFutureSlotIso(192);

    const created = await app.inject({
      method: 'POST',
      url: '/api/v1/appointments',
      headers,
      payload: {
        clientId: fixture.clientId,
        startAt,
        items: [{ serviceId: fixture.serviceId, staffId: fixture.staffId, quantity: 1 }],
      },
    });
    const appointmentId = created.json().data.id;

    const rescheduled = await app.inject({
      method: 'POST',
      url: `/api/v1/appointments/${appointmentId}/reschedule`,
      headers,
      payload: { startAt: newStartAt },
    });

    expect(rescheduled.statusCode).toBe(200);
    expect(new Date(rescheduled.json().data.startAt).toISOString()).toBe(newStartAt);
  });
});
