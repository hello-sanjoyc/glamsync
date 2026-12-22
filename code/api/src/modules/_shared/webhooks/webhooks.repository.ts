import { eq, and } from 'drizzle-orm';
import type { Database } from '../../../db/client.js';
import { webhookEvents, type WebhookEvent, type NewWebhookEvent } from '../../../db/schema/webhook-events.js';

export class WebhooksRepository {
  constructor(private readonly db: Database) {}

  async findByProviderEventId(provider: string, providerEventId: string): Promise<WebhookEvent | undefined> {
    const [row] = await this.db
      .select()
      .from(webhookEvents)
      .where(and(eq(webhookEvents.provider, provider), eq(webhookEvents.providerEventId, providerEventId)))
      .limit(1);
    return row;
  }

  /**
   * Inserts the webhook event idempotently: if a row for this
   * (provider, providerEventId) already exists — a duplicate delivery —
   * returns the existing row instead of erroring, and the caller can skip
   * re-enqueueing processing.
   */
  async insertIdempotent(data: NewWebhookEvent): Promise<{ event: WebhookEvent; isNew: boolean }> {
    const existing = await this.findByProviderEventId(data.provider, data.providerEventId);
    if (existing) return { event: existing, isNew: false };

    const [row] = await this.db
      .insert(webhookEvents)
      .values(data)
      .onConflictDoNothing({ target: [webhookEvents.provider, webhookEvents.providerEventId] })
      .returning();

    if (row) return { event: row, isNew: true };

    // Lost an insert race against a concurrent duplicate delivery — read back the winner's row.
    const winner = await this.findByProviderEventId(data.provider, data.providerEventId);
    if (!winner) throw new Error('Failed to insert or find webhook event after conflict');
    return { event: winner, isNew: false };
  }
}
