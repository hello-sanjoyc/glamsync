import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { createTestApp } from '../helpers/app.js';
import { createBookingFixture, headersFor } from '../helpers/booking-fixtures.js';

function nextFutureSlotIso(hoursFromNow: number): string {
  const date = new Date(Date.now() + hoursFromNow * 60 * 60 * 1000);
  date.setUTCMinutes(0, 0, 0);
  return date.toISOString();
}

describe('idempotency key handling', () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
  });

  it('returns the same appointment for a repeated request with the same Idempotency-Key and body', async () => {
    const fixture = await createBookingFixture(app, 'idem-same');
    const headers = { ...headersFor(fixture), 'idempotency-key': 'test-key-same-body' };
    const payload = {
      clientId: fixture.clientId,
      startAt: nextFutureSlotIso(900),
      items: [{ serviceId: fixture.serviceId, staffId: fixture.staffId, quantity: 1 }],
    };

    const first = await app.inject({ method: 'POST', url: '/api/v1/appointments', headers, payload });
    expect(first.statusCode).toBe(201);
    const firstId = first.json().data.id;

    const second = await app.inject({ method: 'POST', url: '/api/v1/appointments', headers, payload });
    expect(second.statusCode).toBe(201);
    const secondId = second.json().data.id;

    expect(secondId).toBe(firstId);
  });

  it('rejects reuse of the same Idempotency-Key with a different request body', async () => {
    const fixture = await createBookingFixture(app, 'idem-conflict');
    const headers = { ...headersFor(fixture), 'idempotency-key': 'test-key-conflict' };

    const first = await app.inject({
      method: 'POST',
      url: '/api/v1/appointments',
      headers,
      payload: {
        clientId: fixture.clientId,
        startAt: nextFutureSlotIso(920),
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
        startAt: nextFutureSlotIso(940), // different body
        items: [{ serviceId: fixture.serviceId, staffId: fixture.staffId, quantity: 1 }],
      },
    });

    expect(second.statusCode).toBe(409);
    expect(second.json().error.code).toBe('IDEMPOTENCY_KEY_CONFLICT');
  });

  it('creates independent appointments when no Idempotency-Key is supplied', async () => {
    const fixture = await createBookingFixture(app, 'idem-none');
    const headers = headersFor(fixture);

    const first = await app.inject({
      method: 'POST',
      url: '/api/v1/appointments',
      headers,
      payload: {
        clientId: fixture.clientId,
        startAt: nextFutureSlotIso(960),
        items: [{ serviceId: fixture.serviceId, staffId: fixture.staffId, quantity: 1 }],
      },
    });
    const second = await app.inject({
      method: 'POST',
      url: '/api/v1/appointments',
      headers,
      payload: {
        clientId: fixture.clientId,
        startAt: nextFutureSlotIso(980),
        items: [{ serviceId: fixture.serviceId, staffId: fixture.staffId, quantity: 1 }],
      },
    });

    expect(first.statusCode).toBe(201);
    expect(second.statusCode).toBe(201);
    expect(second.json().data.id).not.toBe(first.json().data.id);
  });
});
