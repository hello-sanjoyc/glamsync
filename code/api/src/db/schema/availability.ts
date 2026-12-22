import { pgTable, uuid, varchar, timestamp, text, index } from 'drizzle-orm/pg-core';
import { businesses } from './businesses.js';
import { staff } from './staff.js';

export const blockedSlots = pgTable(
  'blocked_slots',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    businessId: uuid('business_id')
      .notNull()
      .references(() => businesses.id, { onDelete: 'cascade' }),
    staffId: uuid('staff_id').references(() => staff.id, { onDelete: 'cascade' }),
    startsAt: timestamp('starts_at', { withTimezone: true }).notNull(),
    endsAt: timestamp('ends_at', { withTimezone: true }).notNull(),
    reason: text('reason'),
    createdBy: uuid('created_by'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('blocked_slots_business_id_idx').on(table.businessId),
    index('blocked_slots_staff_range_idx').on(table.staffId, table.startsAt, table.endsAt),
  ],
);

export const businessHolidays = pgTable(
  'business_holidays',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    businessId: uuid('business_id')
      .notNull()
      .references(() => businesses.id, { onDelete: 'cascade' }),
    name: varchar('name', { length: 150 }).notNull(),
    date: timestamp('date', { withTimezone: true }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('business_holidays_business_id_idx').on(table.businessId)],
);

export const businessWorkingHours = pgTable(
  'business_working_hours',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    businessId: uuid('business_id')
      .notNull()
      .references(() => businesses.id, { onDelete: 'cascade' }),
    weekday: timestamp('weekday', { withTimezone: false }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('business_working_hours_business_id_idx').on(table.businessId)],
);

export type BlockedSlot = typeof blockedSlots.$inferSelect;
export type BusinessHoliday = typeof businessHolidays.$inferSelect;
