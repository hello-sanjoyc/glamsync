import { db } from '../../../db/client.js';
import { OutboxRepository } from './outbox.repository.js';
import { getRequestContext } from '../../../common/logging/request-context.js';
import type { Executor } from '../../../db/client.js';
import type { OutboxEventType } from './outbox-events.js';

const repo = new OutboxRepository(db);

/**
 * Writes an outbox event as part of an already-open transaction. Must be
 * called with the SAME transaction executor used for the business-table
 * writes it accompanies, so the event only becomes visible if the business
 * change itself commits (the transactional outbox pattern) — see
 * docs/queues.md.
 *
 * Captures the originating HTTP request's requestId (from AsyncLocalStorage
 * — see src/common/logging/request-context.ts) as correlationId, so a log
 * line in the worker/dispatcher can be traced back to the request that
 * triggered it. Falls back to undefined for non-HTTP-triggered writes
 * (there are none yet, but scheduled/background writers may exist later).
 */
export async function emitOutboxEvent(
  businessId: string,
  eventType: OutboxEventType,
  payload: Record<string, unknown>,
  executor: Executor,
): Promise<void> {
  const correlationId = getRequestContext()?.requestId;
  await repo.insert({ businessId, eventType, payload, correlationId }, executor);
}
