import {
  pgTable,
  uuid,
  varchar,
  timestamp,
  text,
  boolean,
  integer,
  time,
  date,
  index,
  primaryKey,
} from 'drizzle-orm/pg-core';
import { businesses } from './businesses.js';
import { users } from './users.js';
import { services } from './services.js';

export const staff = pgTable(
  'staff',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    businessId: uuid('business_id')
      .notNull()
      .references(() => businesses.id, { onDelete: 'cascade' }),
    userId: uuid('user_id').references(() => users.id, { onDelete: 'set null' }),
    displayName: varchar('display_name', { length: 150 }).notNull(),
    email: varchar('email', { length: 255 }),
    phone: varchar('phone', { length: 32 }),
    designation: varchar('designation', { length: 100 }),
    avatarUrl: varchar('avatar_url', { length: 512 }),
    bio: text('bio'),
    isBookable: boolean('is_bookable').notNull().default(true),
    status: varchar('status', { length: 20 }).notNull().default('active'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('staff_business_id_idx').on(table.businessId),
    index('staff_status_idx').on(table.businessId, table.status),
  ],
);

export const staffServices = pgTable(
  'staff_services',
  {
    businessId: uuid('business_id')
      .notNull()
      .references(() => businesses.id, { onDelete: 'cascade' }),
    staffId: uuid('staff_id')
      .notNull()
      .references(() => staff.id, { onDelete: 'cascade' }),
    serviceId: uuid('service_id')
      .notNull()
      .references(() => services.id, { onDelete: 'cascade' }),
  },
  (table) => [
    primaryKey({ columns: [table.staffId, table.serviceId] }),
    index('staff_services_business_id_idx').on(table.businessId),
    index('staff_services_service_id_idx').on(table.serviceId),
  ],
);

export const staffWorkingHours = pgTable(
  'staff_working_hours',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    businessId: uuid('business_id')
      .notNull()
      .references(() => businesses.id, { onDelete: 'cascade' }),
    staffId: uuid('staff_id')
      .notNull()
      .references(() => staff.id, { onDelete: 'cascade' }),
    weekday: integer('weekday').notNull(),
    startLocalTime: time('start_local_time').notNull(),
    endLocalTime: time('end_local_time').notNull(),
    effectiveFrom: date('effective_from'),
    effectiveUntil: date('effective_until'),
  },
  (table) => [
    index('staff_working_hours_staff_id_idx').on(table.staffId),
    index('staff_working_hours_business_weekday_idx').on(table.businessId, table.weekday),
  ],
);

export const staffBreaks = pgTable(
  'staff_breaks',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    businessId: uuid('business_id')
      .notNull()
      .references(() => businesses.id, { onDelete: 'cascade' }),
    staffId: uuid('staff_id')
      .notNull()
      .references(() => staff.id, { onDelete: 'cascade' }),
    weekday: integer('weekday').notNull(),
    startLocalTime: time('start_local_time').notNull(),
    endLocalTime: time('end_local_time').notNull(),
  },
  (table) => [index('staff_breaks_staff_id_idx').on(table.staffId)],
);

export const staffTimeOff = pgTable(
  'staff_time_off',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    businessId: uuid('business_id')
      .notNull()
      .references(() => businesses.id, { onDelete: 'cascade' }),
    staffId: uuid('staff_id')
      .notNull()
      .references(() => staff.id, { onDelete: 'cascade' }),
    startsAt: timestamp('starts_at', { withTimezone: true }).notNull(),
    endsAt: timestamp('ends_at', { withTimezone: true }).notNull(),
    reason: text('reason'),
    status: varchar('status', { length: 20 }).notNull().default('approved'),
  },
  (table) => [
    index('staff_time_off_staff_id_idx').on(table.staffId),
    index('staff_time_off_range_idx').on(table.staffId, table.startsAt, table.endsAt),
  ],
);

export type Staff = typeof staff.$inferSelect;
export type NewStaff = typeof staff.$inferInsert;
export type StaffWorkingHours = typeof staffWorkingHours.$inferSelect;
export type StaffBreak = typeof staffBreaks.$inferSelect;
export type StaffTimeOff = typeof staffTimeOff.$inferSelect;
