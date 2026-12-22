import { pgTable, uuid, varchar, timestamp, integer, index, uniqueIndex } from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';
import { businesses } from './businesses.js';
import { appointments } from './appointments.js';
import { clients } from './clients.js';

export const paymentOrders = pgTable(
  'payment_orders',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    businessId: uuid('business_id')
      .notNull()
      .references(() => businesses.id, { onDelete: 'cascade' }),
    appointmentId: uuid('appointment_id').references(() => appointments.id, {
      onDelete: 'set null',
    }),
    provider: varchar('provider', { length: 30 }).notNull(),
    providerOrderId: varchar('provider_order_id', { length: 150 }).notNull(),
    amountMinor: integer('amount_minor').notNull(),
    currency: varchar('currency', { length: 8 }).notNull(),
    status: varchar('status', { length: 20 }).notNull().default('created'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('payment_orders_provider_order_unique').on(table.provider, table.providerOrderId),
    index('payment_orders_business_id_idx').on(table.businessId),
    index('payment_orders_appointment_id_idx').on(table.appointmentId),
  ],
);

export const payments = pgTable(
  'payments',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    businessId: uuid('business_id')
      .notNull()
      .references(() => businesses.id, { onDelete: 'cascade' }),
    appointmentId: uuid('appointment_id').references(() => appointments.id, {
      onDelete: 'set null',
    }),
    paymentOrderId: uuid('payment_order_id').references(() => paymentOrders.id, {
      onDelete: 'set null',
    }),
    clientId: uuid('client_id')
      .notNull()
      .references(() => clients.id, { onDelete: 'restrict' }),
    provider: varchar('provider', { length: 30 }).notNull(),
    providerPaymentId: varchar('provider_payment_id', { length: 150 }),
    amountMinor: integer('amount_minor').notNull(),
    currency: varchar('currency', { length: 8 }).notNull(),
    method: varchar('method', { length: 30 }).notNull(),
    status: varchar('status', { length: 20 }).notNull().default('pending'),
    referenceNumber: varchar('reference_number', { length: 255 }),
    mrNumber: varchar('mr_number', { length: 100 }),
    capturedAt: timestamp('captured_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('payments_provider_payment_unique')
      .on(table.provider, table.providerPaymentId)
      .where(sql`provider_payment_id is not null`),
    index('payments_business_id_idx').on(table.businessId),
    index('payments_appointment_id_idx').on(table.appointmentId),
    index('payments_client_id_idx').on(table.clientId),
  ],
);

export const refunds = pgTable(
  'refunds',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    businessId: uuid('business_id')
      .notNull()
      .references(() => businesses.id, { onDelete: 'cascade' }),
    paymentId: uuid('payment_id')
      .notNull()
      .references(() => payments.id, { onDelete: 'restrict' }),
    amountMinor: integer('amount_minor').notNull(),
    providerRefundId: varchar('provider_refund_id', { length: 150 }),
    status: varchar('status', { length: 20 }).notNull().default('pending'),
    reason: varchar('reason', { length: 255 }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('refunds_business_id_idx').on(table.businessId),
    index('refunds_payment_id_idx').on(table.paymentId),
  ],
);

export type PaymentOrder = typeof paymentOrders.$inferSelect;
export type Payment = typeof payments.$inferSelect;
export type NewPayment = typeof payments.$inferInsert;
export type Refund = typeof refunds.$inferSelect;
