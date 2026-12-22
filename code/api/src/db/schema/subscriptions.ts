import {
  pgTable,
  uuid,
  varchar,
  timestamp,
  integer,
  jsonb,
  boolean,
  index,
  uniqueIndex,
} from 'drizzle-orm/pg-core';
import { businesses } from './businesses.js';

export const plans = pgTable(
  'plans',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    code: varchar('code', { length: 50 }).notNull(),
    name: varchar('name', { length: 100 }).notNull(),
    priceMinor: integer('price_minor').notNull().default(0),
    currency: varchar('currency', { length: 8 }).notNull().default('INR'),
    billingPeriod: varchar('billing_period', { length: 20 }).notNull().default('monthly'),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex('plans_code_unique').on(table.code)],
);

export const planLimits = pgTable(
  'plan_limits',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    planId: uuid('plan_id')
      .notNull()
      .references(() => plans.id, { onDelete: 'cascade' }),
    bookingsPerCycle: integer('bookings_per_cycle'),
    maxStaff: integer('max_staff'),
    maxClients: integer('max_clients'),
    emailMessagesPerCycle: integer('email_messages_per_cycle'),
    whatsappMessagesPerCycle: integer('whatsapp_messages_per_cycle'),
    campaignSendsPerCycle: integer('campaign_sends_per_cycle'),
    fileStorageMb: integer('file_storage_mb'),
    analyticsAccess: boolean('analytics_access').notNull().default(false),
  },
  (table) => [uniqueIndex('plan_limits_plan_id_unique').on(table.planId)],
);

export const businessSubscriptions = pgTable(
  'business_subscriptions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    businessId: uuid('business_id')
      .notNull()
      .references(() => businesses.id, { onDelete: 'cascade' }),
    planId: uuid('plan_id')
      .notNull()
      .references(() => plans.id, { onDelete: 'restrict' }),
    status: varchar('status', { length: 20 }).notNull().default('trialing'),
    startedAt: timestamp('started_at', { withTimezone: true }).notNull().defaultNow(),
    currentPeriodEnd: timestamp('current_period_end', { withTimezone: true }),
    cancelledAt: timestamp('cancelled_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('business_subscriptions_business_id_unique').on(table.businessId),
    index('business_subscriptions_status_idx').on(table.status),
  ],
);

export const subscriptionCycles = pgTable(
  'subscription_cycles',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    businessSubscriptionId: uuid('business_subscription_id')
      .notNull()
      .references(() => businessSubscriptions.id, { onDelete: 'cascade' }),
    cycleStart: timestamp('cycle_start', { withTimezone: true }).notNull(),
    cycleEnd: timestamp('cycle_end', { withTimezone: true }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('subscription_cycles_business_subscription_id_idx').on(table.businessSubscriptionId),
    uniqueIndex('subscription_cycles_subscription_period_unique').on(
      table.businessSubscriptionId,
      table.cycleStart,
    ),
  ],
);

export const usageCounters = pgTable(
  'usage_counters',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    businessId: uuid('business_id')
      .notNull()
      .references(() => businesses.id, { onDelete: 'cascade' }),
    subscriptionCycleId: uuid('subscription_cycle_id')
      .notNull()
      .references(() => subscriptionCycles.id, { onDelete: 'cascade' }),
    metric: varchar('metric', { length: 50 }).notNull(),
    count: integer('count').notNull().default(0),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('usage_counters_cycle_metric_unique').on(table.subscriptionCycleId, table.metric),
    index('usage_counters_business_id_idx').on(table.businessId),
  ],
);

export const usageEvents = pgTable(
  'usage_events',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    businessId: uuid('business_id')
      .notNull()
      .references(() => businesses.id, { onDelete: 'cascade' }),
    subscriptionCycleId: uuid('subscription_cycle_id').references(() => subscriptionCycles.id, {
      onDelete: 'set null',
    }),
    metric: varchar('metric', { length: 50 }).notNull(),
    quantity: integer('quantity').notNull().default(1),
    referenceId: uuid('reference_id'),
    metadata: jsonb('metadata').$type<Record<string, unknown>>(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('usage_events_business_id_idx').on(table.businessId)],
);

export const subscriptionInvoices = pgTable(
  'subscription_invoices',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    businessSubscriptionId: uuid('business_subscription_id')
      .notNull()
      .references(() => businessSubscriptions.id, { onDelete: 'cascade' }),
    amountMinor: integer('amount_minor').notNull(),
    currency: varchar('currency', { length: 8 }).notNull(),
    status: varchar('status', { length: 20 }).notNull().default('pending'),
    issuedAt: timestamp('issued_at', { withTimezone: true }).notNull().defaultNow(),
    paidAt: timestamp('paid_at', { withTimezone: true }),
  },
  (table) => [
    index('subscription_invoices_business_subscription_id_idx').on(table.businessSubscriptionId),
  ],
);

export type Plan = typeof plans.$inferSelect;
export type PlanLimit = typeof planLimits.$inferSelect;
export type BusinessSubscription = typeof businessSubscriptions.$inferSelect;
export type SubscriptionCycle = typeof subscriptionCycles.$inferSelect;
export type UsageCounter = typeof usageCounters.$inferSelect;
export type UsageEvent = typeof usageEvents.$inferSelect;
export type SubscriptionInvoice = typeof subscriptionInvoices.$inferSelect;
