import { pgTable, uuid, varchar, timestamp, jsonb, text, index, uniqueIndex } from 'drizzle-orm/pg-core';

export const webhookEvents = pgTable(
  'webhook_events',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    provider: varchar('provider', { length: 30 }).notNull(),
    providerEventId: varchar('provider_event_id', { length: 150 }).notNull(),
    eventType: varchar('event_type', { length: 100 }),
    payload: jsonb('payload').$type<Record<string, unknown>>().notNull(),
    signatureValid: varchar('signature_valid', { length: 10 }).notNull().default('true'),
    status: varchar('status', { length: 20 }).notNull().default('received'),
    processedAt: timestamp('processed_at', { withTimezone: true }),
    lastError: text('last_error'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('webhook_events_provider_event_unique').on(table.provider, table.providerEventId),
    index('webhook_events_status_idx').on(table.status),
    index('webhook_events_created_at_idx').on(table.createdAt),
  ],
);

export type WebhookEvent = typeof webhookEvents.$inferSelect;
export type NewWebhookEvent = typeof webhookEvents.$inferInsert;
