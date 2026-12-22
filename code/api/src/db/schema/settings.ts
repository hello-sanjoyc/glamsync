import { pgTable, uuid, timestamp, jsonb, boolean, integer, uniqueIndex } from 'drizzle-orm/pg-core';
import { businesses } from './businesses.js';

export const businessSettings = pgTable(
  'business_settings',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    businessId: uuid('business_id')
      .notNull()
      .references(() => businesses.id, { onDelete: 'cascade' }),
    bookingLeadTimeMinutes: integer('booking_lead_time_minutes').notNull().default(30),
    bookingMaxAdvanceDays: integer('booking_max_advance_days').notNull().default(60),
    cancellationWindowHours: integer('cancellation_window_hours').notNull().default(24),
    // Defaulted false: there is no client-facing booking page yet, so a new
    // business should not start advertising a feature that does not exist.
    allowOnlineBooking: boolean('allow_online_booking').notNull().default(false),
    allowOnlineRescheduling: boolean('allow_online_rescheduling').notNull().default(false),
    allowOnlineCancellation: boolean('allow_online_cancellation').notNull().default(false),
    taxEnabled: boolean('tax_enabled').notNull().default(false),
    taxPercentage: integer('tax_percentage').notNull().default(0),
    reminderHoursBefore: jsonb('reminder_hours_before').$type<number[]>().notNull().default([24, 2]),
    notificationPreferences: jsonb('notification_preferences').$type<Record<string, unknown>>(),
    paymentSettings: jsonb('payment_settings').$type<Record<string, unknown>>(),
    bookingSettings: jsonb('booking_settings').$type<Record<string, unknown>>(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex('business_settings_business_id_unique').on(table.businessId)],
);

export type BusinessSettings = typeof businessSettings.$inferSelect;
export type NewBusinessSettings = typeof businessSettings.$inferInsert;
