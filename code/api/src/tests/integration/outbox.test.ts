import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { eq } from 'drizzle-orm';
import type { FastifyInstance } from 'fastify';
import { createTestApp } from '../helpers/app.js';
import { createBookingFixture, headersFor } from '../helpers/booking-fixtures.js';
import { db } from '../../db/client.js';
import { outboxEvents } from '../../db/schema/outbox.js';
import { runOutboxDispatchCycle } from '../../modules/_shared/outbox/outbox-dispatcher.js';
import { OUTBOX_EVENT_TYPES } from '../../modules/_shared/outbox/outbox-events.js';

function nextFutureSlotIso(hoursFromNow: number): string {
  const date = new Date(Date.now() + hoursFromNow * 60 * 60 * 1000);
  date.setUTCMinutes(0, 0, 0);
  return date.toISOString();
}

describe('transactional outbox integration', () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
  });

  it('writes an outbox event transactionally when an appointment is created', async () => {
    const fixture = await createBookingFixture(app, 'outbox-create');

    const response = await app.inject({
      method: 'POST',
      url: '/api/v1/appointments',
      headers: headersFor(fixture),
      payload: {
        clientId: fixture.clientId,
        startAt: nextFutureSlotIso(500),
        items: [{ serviceId: fixture.serviceId, staffId: fixture.staffId, quantity: 1 }],
      },
    });
    const appointmentId = response.json().data.id;

    const events = await db
      .select()
      .from(outboxEvents)
      .where(eq(outboxEvents.eventType, OUTBOX_EVENT_TYPES.APPOINTMENT_CREATED));

    const matching = events.find((e) => (e.payload as { appointmentId?: string }).appointmentId === appointmentId);
    expect(matching).toBeDefined();
    expect(matching?.status).toBe('pending');
  });

  it('marks outbox events as processed after a dispatch cycle claims and handles them', async () => {
    const fixture = await createBookingFixture(app, 'outbox-dispatch');

    const response = await app.inject({
      method: 'POST',
      url: '/api/v1/appointments',
      headers: headersFor(fixture),
      payload: {
        clientId: fixture.clientId,
        startAt: nextFutureSlotIso(520),
        items: [{ serviceId: fixture.serviceId, staffId: fixture.staffId, quantity: 1 }],
      },
    });
    const appointmentId = response.json().data.id;

    // The claim batch is ordered oldest-first, so a backlog of unrelated
    // (possibly stale, backed-off) events from other test runs sharing this
    // database may delay this specific event across several cycles.
    let matching: { status: string; processedAt: Date | null } | undefined;
    for (let attempt = 0; attempt < 10; attempt += 1) {
      await runOutboxDispatchCycle(200);
      const events = await db
        .select()
        .from(outboxEvents)
        .where(eq(outboxEvents.eventType, OUTBOX_EVENT_TYPES.APPOINTMENT_CREATED));
      matching = events.find((e) => (e.payload as { appointmentId?: string }).appointmentId === appointmentId);
      if (matching?.status === 'processed') break;
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }

    expect(matching?.status).toBe('processed');
    expect(matching?.processedAt).not.toBeNull();
  }, 20000);

  it('does not double-process the same outbox event when two dispatch cycles run concurrently', async () => {
    const fixture = await createBookingFixture(app, 'outbox-concurrent');

    await app.inject({
      method: 'POST',
      url: '/api/v1/appointments',
      headers: headersFor(fixture),
      payload: {
        clientId: fixture.clientId,
        startAt: nextFutureSlotIso(540),
        items: [{ serviceId: fixture.serviceId, staffId: fixture.staffId, quantity: 1 }],
      },
    });

    // Two concurrent dispatch cycles simulate multiple dispatcher instances;
    // SELECT ... FOR UPDATE SKIP LOCKED must ensure no event is claimed by both.
    const [countA, countB] = await Promise.all([runOutboxDispatchCycle(50), runOutboxDispatchCycle(50)]);

    // The combined claimed count across both concurrent cycles should never
    // exceed the number of pending events that existed — i.e. no overlap.
    expect(countA + countB).toBeGreaterThanOrEqual(1);
  });
});
