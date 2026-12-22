import {
  pgTable,
  uuid,
  varchar,
  timestamp,
  text,
  integer,
  jsonb,
  index,
  uniqueIndex,
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';
import { businesses } from './businesses.js';
import { clients } from './clients.js';
import { appointments } from './appointments.js';
import { marketingCampaigns } from './marketing.js';

export const messageTemplates = pgTable(
  'message_templates',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    businessId: uuid('business_id').references(() => businesses.id, { onDelete: 'cascade' }),
    channel: varchar('channel', { length: 20 }).notNull(),
    code: varchar('code', { length: 100 }).notNull(),
    name: varchar('name', { length: 150 }).notNull(),
    providerTemplateName: varchar('provider_template_name', { length: 150 }),
    subject: varchar('subject', { length: 255 }),
    body: text('body').notNull(),
    variables: jsonb('variables').$type<string[]>().notNull().default([]),
    isActive: integer('is_active').notNull().default(1),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('message_templates_business_channel_code_unique').on(
      table.businessId,
      table.channel,
      table.code,
    ),
    index('message_templates_business_id_idx').on(table.businessId),
  ],
);

export const conversations = pgTable(
  'conversations',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    businessId: uuid('business_id')
      .notNull()
      .references(() => businesses.id, { onDelete: 'cascade' }),
    clientId: uuid('client_id')
      .notNull()
      .references(() => clients.id, { onDelete: 'cascade' }),
    channel: varchar('channel', { length: 20 }).notNull(),
    lastMessageAt: timestamp('last_message_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('conversations_business_client_channel_unique').on(
      table.businessId,
      table.clientId,
      table.channel,
    ),
    index('conversations_business_id_idx').on(table.businessId),
  ],
);

export const outboundMessages = pgTable(
  'outbound_messages',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    businessId: uuid('business_id')
      .notNull()
      .references(() => businesses.id, { onDelete: 'cascade' }),
    conversationId: uuid('conversation_id').references(() => conversations.id, {
      onDelete: 'set null',
    }),
    clientId: uuid('client_id').references(() => clients.id, { onDelete: 'set null' }),
    channel: varchar('channel', { length: 20 }).notNull(),
    provider: varchar('provider', { length: 30 }).notNull(),
    recipient: varchar('recipient', { length: 255 }).notNull(),
    templateId: uuid('template_id').references(() => messageTemplates.id, {
      onDelete: 'set null',
    }),
    templateVariables: jsonb('template_variables').$type<Record<string, unknown>>(),
    campaignId: uuid('campaign_id').references(() => marketingCampaigns.id, {
      onDelete: 'set null',
    }),
    appointmentId: uuid('appointment_id').references(() => appointments.id, {
      onDelete: 'set null',
    }),
    subject: varchar('subject', { length: 255 }),
    body: text('body'),
    scheduledAt: timestamp('scheduled_at', { withTimezone: true }),
    sentAt: timestamp('sent_at', { withTimezone: true }),
    providerMessageId: varchar('provider_message_id', { length: 150 }),
    status: varchar('status', { length: 20 }).notNull().default('queued'),
    retryCount: integer('retry_count').notNull().default(0),
    failureCode: varchar('failure_code', { length: 50 }),
    failureReason: text('failure_reason'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('outbound_messages_business_id_idx').on(table.businessId),
    index('outbound_messages_conversation_id_idx').on(table.conversationId),
    index('outbound_messages_status_idx').on(table.businessId, table.status),
    index('outbound_messages_provider_message_id_idx').on(table.providerMessageId),
  ],
);

export const inboundMessages = pgTable(
  'inbound_messages',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    businessId: uuid('business_id')
      .notNull()
      .references(() => businesses.id, { onDelete: 'cascade' }),
    conversationId: uuid('conversation_id').references(() => conversations.id, {
      onDelete: 'set null',
    }),
    clientId: uuid('client_id').references(() => clients.id, { onDelete: 'set null' }),
    channel: varchar('channel', { length: 20 }).notNull(),
    provider: varchar('provider', { length: 30 }).notNull(),
    sender: varchar('sender', { length: 255 }).notNull(),
    providerMessageId: varchar('provider_message_id', { length: 150 }).notNull(),
    body: text('body'),
    rawPayload: jsonb('raw_payload').$type<Record<string, unknown>>(),
    receivedAt: timestamp('received_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('inbound_messages_provider_message_unique').on(
      table.provider,
      table.providerMessageId,
    ),
    index('inbound_messages_business_id_idx').on(table.businessId),
    index('inbound_messages_conversation_id_idx').on(table.conversationId),
  ],
);

export const messageDeliveryEvents = pgTable(
  'message_delivery_events',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    outboundMessageId: uuid('outbound_message_id')
      .notNull()
      .references(() => outboundMessages.id, { onDelete: 'cascade' }),
    provider: varchar('provider', { length: 30 }).notNull(),
    providerEventId: varchar('provider_event_id', { length: 150 }),
    status: varchar('status', { length: 20 }).notNull(),
    rawPayload: jsonb('raw_payload').$type<Record<string, unknown>>(),
    occurredAt: timestamp('occurred_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('message_delivery_events_outbound_message_id_idx').on(table.outboundMessageId),
    uniqueIndex('message_delivery_events_provider_event_unique')
      .on(table.provider, table.providerEventId)
      .where(sql`provider_event_id is not null`),
  ],
);

export const communicationConsents = pgTable(
  'communication_consents',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    businessId: uuid('business_id')
      .notNull()
      .references(() => businesses.id, { onDelete: 'cascade' }),
    clientId: uuid('client_id')
      .notNull()
      .references(() => clients.id, { onDelete: 'cascade' }),
    channel: varchar('channel', { length: 20 }).notNull(),
    consentStatus: varchar('consent_status', { length: 20 }).notNull().default('unknown'),
    source: varchar('source', { length: 50 }),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('communication_consents_business_client_channel_unique').on(
      table.businessId,
      table.clientId,
      table.channel,
    ),
  ],
);

export type MessageTemplate = typeof messageTemplates.$inferSelect;
export type Conversation = typeof conversations.$inferSelect;
export type OutboundMessage = typeof outboundMessages.$inferSelect;
export type NewOutboundMessage = typeof outboundMessages.$inferInsert;
export type InboundMessage = typeof inboundMessages.$inferSelect;
export type MessageDeliveryEvent = typeof messageDeliveryEvents.$inferSelect;
export type CommunicationConsent = typeof communicationConsents.$inferSelect;
