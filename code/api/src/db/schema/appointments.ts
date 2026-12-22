import {
  pgTable,
  uuid,
  varchar,
  timestamp,
  text,
  integer,
  index,
  uniqueIndex,
} from 'drizzle-orm/pg-core';
import { businesses } from './businesses.js';
import { clients } from './clients.js';
import { services } from './services.js';
import { packages } from './packages.js';
import { staff } from './staff.js';
import { users } from './users.js';

export const appointments = pgTable(
  'appointments',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    businessId: uuid('business_id')
      .notNull()
      .references(() => businesses.id, { onDelete: 'cascade' }),
    appointmentNumber: varchar('appointment_number', { length: 30 }).notNull(),
    clientId: uuid('client_id')
      .notNull()
      .references(() => clients.id, { onDelete: 'restrict' }),
    startAt: timestamp('start_at', { withTimezone: true }).notNull(),
    endAt: timestamp('end_at', { withTimezone: true }).notNull(),
    businessTimezone: varchar('business_timezone', { length: 64 }).notNull(),
    status: varchar('status', { length: 20 }).notNull().default('pending'),
    source: varchar('source', { length: 20 }).notNull().default('dashboard'),
    currency: varchar('currency', { length: 8 }).notNull(),
    subtotalMinor: integer('subtotal_minor').notNull().default(0),
    discountMinor: integer('discount_minor').notNull().default(0),
    taxMinor: integer('tax_minor').notNull().default(0),
    totalMinor: integer('total_minor').notNull().default(0),
    paymentStatus: varchar('payment_status', { length: 20 }).notNull().default('unpaid'),
    location: text('location'),
    customerNotes: text('customer_notes'),
    internalNotes: text('internal_notes'),
    cancellationReason: text('cancellation_reason'),
    cancelledAt: timestamp('cancelled_at', { withTimezone: true }),
    completedAt: timestamp('completed_at', { withTimezone: true }),
    // Set once the Google Calendar sync dispatcher successfully creates an
    // event for this appointment (see modules/integrations/google-calendar).
    // Null when the business has never connected Calendar, or the event
    // creation job has not run (or failed) yet. Used to find the matching
    // event again on reschedule/cancel.
    googleCalendarEventId: varchar('google_calendar_event_id', { length: 255 }),
    createdBy: uuid('created_by').references(() => users.id, { onDelete: 'set null' }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
    version: integer('version').notNull().default(1),
  },
  (table) => [
    uniqueIndex('appointments_business_number_unique').on(table.businessId, table.appointmentNumber),
    index('appointments_business_id_idx').on(table.businessId),
    index('appointments_business_start_idx').on(table.businessId, table.startAt),
    index('appointments_client_id_idx').on(table.clientId),
    index('appointments_status_idx').on(table.businessId, table.status),
  ],
);

export const appointmentItems = pgTable(
  'appointment_items',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    businessId: uuid('business_id')
      .notNull()
      .references(() => businesses.id, { onDelete: 'cascade' }),
    appointmentId: uuid('appointment_id')
      .notNull()
      .references(() => appointments.id, { onDelete: 'cascade' }),
    serviceId: uuid('service_id').references(() => services.id, { onDelete: 'set null' }),
    packageId: uuid('package_id').references(() => packages.id, { onDelete: 'set null' }),
    nameSnapshot: varchar('name_snapshot', { length: 150 }).notNull(),
    durationMinutes: integer('duration_minutes').notNull(),
    quantity: integer('quantity').notNull().default(1),
    unitPriceMinor: integer('unit_price_minor').notNull(),
    lineTotalMinor: integer('line_total_minor').notNull(),
  },
  (table) => [index('appointment_items_appointment_id_idx').on(table.appointmentId)],
);

export const appointmentStaffAssignments = pgTable(
  'appointment_staff_assignments',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    businessId: uuid('business_id')
      .notNull()
      .references(() => businesses.id, { onDelete: 'cascade' }),
    appointmentId: uuid('appointment_id')
      .notNull()
      .references(() => appointments.id, { onDelete: 'cascade' }),
    appointmentItemId: uuid('appointment_item_id').references(() => appointmentItems.id, {
      onDelete: 'cascade',
    }),
    staffId: uuid('staff_id')
      .notNull()
      .references(() => staff.id, { onDelete: 'restrict' }),
    startAt: timestamp('start_at', { withTimezone: true }).notNull(),
    endAt: timestamp('end_at', { withTimezone: true }).notNull(),
    cancelledAt: timestamp('cancelled_at', { withTimezone: true }),
  },
  (table) => [
    index('appointment_staff_assignments_appointment_id_idx').on(table.appointmentId),
    index('appointment_staff_assignments_staff_range_idx').on(
      table.staffId,
      table.startAt,
      table.endAt,
    ),
  ],
);

export const appointmentStatusHistory = pgTable(
  'appointment_status_history',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    businessId: uuid('business_id')
      .notNull()
      .references(() => businesses.id, { onDelete: 'cascade' }),
    appointmentId: uuid('appointment_id')
      .notNull()
      .references(() => appointments.id, { onDelete: 'cascade' }),
    oldStatus: varchar('old_status', { length: 20 }),
    newStatus: varchar('new_status', { length: 20 }).notNull(),
    actorUserId: uuid('actor_user_id').references(() => users.id, { onDelete: 'set null' }),
    reason: text('reason'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('appointment_status_history_appointment_id_idx').on(table.appointmentId)],
);

export type Appointment = typeof appointments.$inferSelect;
export type NewAppointment = typeof appointments.$inferInsert;
export type AppointmentItem = typeof appointmentItems.$inferSelect;
export type AppointmentStaffAssignment = typeof appointmentStaffAssignments.$inferSelect;
export type AppointmentStatusHistory = typeof appointmentStatusHistory.$inferSelect;
