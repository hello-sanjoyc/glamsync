import { pgTable, uuid, varchar, timestamp, index, uniqueIndex } from 'drizzle-orm/pg-core';
import { businesses } from './businesses.js';
import { appointments } from './appointments.js';

export const publicBookingTokens = pgTable(
  'public_booking_tokens',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    businessId: uuid('business_id')
      .notNull()
      .references(() => businesses.id, { onDelete: 'cascade' }),
    appointmentId: uuid('appointment_id')
      .notNull()
      .references(() => appointments.id, { onDelete: 'cascade' }),
    reference: varchar('reference', { length: 40 }).notNull(),
    tokenHash: varchar('token_hash', { length: 128 }).notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('public_booking_tokens_reference_unique').on(table.reference),
    index('public_booking_tokens_appointment_id_idx').on(table.appointmentId),
  ],
);

export type PublicBookingToken = typeof publicBookingTokens.$inferSelect;
export type NewPublicBookingToken = typeof publicBookingTokens.$inferInsert;
