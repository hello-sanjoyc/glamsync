import { and, eq, inArray, lte, sql } from 'drizzle-orm';
import type { Database, Executor } from '../../../db/client.js';
import { outboxEvents, type OutboxEvent, type NewOutboxEvent } from '../../../db/schema/outbox.js';

export class OutboxRepository {
  constructor(private readonly db: Database) {}

  async insert(data: NewOutboxEvent, executor: Executor = this.db): Promise<OutboxEvent> {
    const [row] = await executor.insert(outboxEvents).values(data).returning();
    if (!row) throw new Error('Failed to insert outbox event');
    return row;
  }

  /**
   * Locks and claims a batch of pending, due outbox events using
   * SELECT ... FOR UPDATE SKIP LOCKED so multiple dispatcher instances can
   * run concurrently without double-processing the same event. Uses
   * Drizzle's query builder (not raw SQL) so result rows are mapped back to
   * camelCase columns correctly.
   */
  async claimBatch(batchSize: number): Promise<OutboxEvent[]> {
    return this.db.transaction(async (tx) => {
      const claimed = await tx
        .select()
        .from(outboxEvents)
        .where(and(eq(outboxEvents.status, 'pending'), lte(outboxEvents.availableAt, new Date())))
        .orderBy(outboxEvents.availableAt)
        .limit(batchSize)
        .for('update', { skipLocked: true });

      if (claimed.length === 0) return [];

      const ids = claimed.map((r) => r.id);
      await tx.update(outboxEvents).set({ status: 'processing' }).where(inArray(outboxEvents.id, ids));

      return claimed;
    });
  }

  async markProcessed(id: string): Promise<void> {
    await this.db
      .update(outboxEvents)
      .set({ status: 'processed', processedAt: new Date() })
      .where(eq(outboxEvents.id, id));
  }

  async markFailed(id: string, error: string, nextAvailableAt: Date): Promise<void> {
    await this.db
      .update(outboxEvents)
      .set({
        status: 'pending',
        lastError: error,
        attempts: sql`${outboxEvents.attempts} + 1`,
        availableAt: nextAvailableAt,
      })
      .where(eq(outboxEvents.id, id));
  }

  async markDead(id: string, error: string): Promise<void> {
    await this.db
      .update(outboxEvents)
      .set({ status: 'dead', lastError: error })
      .where(eq(outboxEvents.id, id));
  }

  async findStuckProcessing(olderThanMs: number): Promise<OutboxEvent[]> {
    const cutoff = new Date(Date.now() - olderThanMs);
    return this.db
      .select()
      .from(outboxEvents)
      .where(and(eq(outboxEvents.status, 'processing'), lte(outboxEvents.availableAt, cutoff)));
  }

  async reclaimStuck(olderThanMs: number): Promise<number> {
    const cutoff = new Date(Date.now() - olderThanMs);
    const result = await this.db
      .update(outboxEvents)
      .set({ status: 'pending' })
      .where(and(eq(outboxEvents.status, 'processing'), lte(outboxEvents.availableAt, cutoff)))
      .returning({ id: outboxEvents.id });
    return result.length;
  }
}
