import { eq } from 'drizzle-orm';
import type { Database } from '../../db/client.js';
import { outboundMessages, type OutboundMessage, type NewOutboundMessage } from '../../db/schema/messages.js';
import { isForwardDeliveryTransition } from './delivery-status-order.js';

export class OutboundMessagesRepository {
  constructor(private readonly db: Database) {}

  async create(data: NewOutboundMessage): Promise<OutboundMessage> {
    const [row] = await this.db.insert(outboundMessages).values(data).returning();
    if (!row) throw new Error('Failed to create outbound message');
    return row;
  }

  async findById(id: string): Promise<OutboundMessage | undefined> {
    const [row] = await this.db.select().from(outboundMessages).where(eq(outboundMessages.id, id)).limit(1);
    return row;
  }

  async markSent(id: string, providerMessageId?: string): Promise<void> {
    await this.db
      .update(outboundMessages)
      .set({ status: 'sent', sentAt: new Date(), providerMessageId: providerMessageId ?? null })
      .where(eq(outboundMessages.id, id));
  }

  async markFailed(id: string, _code: string, reason: string, attempt: number): Promise<void> {
    await this.db
      .update(outboundMessages)
      .set({ status: 'failed', body: reason, retryCount: attempt })
      .where(eq(outboundMessages.id, id));
  }

  async incrementRetry(id: string, attempt: number): Promise<void> {
    await this.db
      .update(outboundMessages)
      .set({ retryCount: attempt })
      .where(eq(outboundMessages.id, id));
  }

  async updateDeliveryStatus(id: string, status: string): Promise<void> {
    const current = await this.findById(id);
    if (!current) return;
    if (!isForwardDeliveryTransition(current.status, status)) return;
    await this.db.update(outboundMessages).set({ status }).where(eq(outboundMessages.id, id));
  }
}
