import {
  pgTable,
  uuid,
  varchar,
  timestamp,
  text,
  date,
  jsonb,
  index,
  uniqueIndex,
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';
import { businesses } from './businesses.js';

export const clients = pgTable(
  'clients',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    businessId: uuid('business_id')
      .notNull()
      .references(() => businesses.id, { onDelete: 'cascade' }),
    fullName: varchar('full_name', { length: 150 }).notNull(),
    email: varchar('email', { length: 255 }),
    normalizedPhone: varchar('normalized_phone', { length: 32 }),
    countryCode: varchar('country_code', { length: 8 }),
    addressLine1: varchar('address_line1', { length: 255 }),
    city: varchar('city', { length: 100 }),
    state: varchar('state', { length: 100 }),
    postalCode: varchar('postal_code', { length: 20 }),
    dateOfBirth: date('date_of_birth'),
    anniversaryDate: date('anniversary_date'),
    gender: varchar('gender', { length: 20 }),
    preferredContactChannel: varchar('preferred_contact_channel', { length: 20 }),
    marketingConsentStatus: varchar('marketing_consent_status', { length: 20 })
      .notNull()
      .default('unknown'),
    marketingConsentAt: timestamp('marketing_consent_at', { withTimezone: true }),
    notes: text('notes'),
    preferences: jsonb('preferences').$type<Record<string, unknown>>(),
    allergies: text('allergies'),
    tags: jsonb('tags').$type<string[]>().notNull().default([]),
    status: varchar('status', { length: 20 }).notNull().default('active'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
  },
  (table) => [
    index('clients_business_id_idx').on(table.businessId),
    index('clients_business_phone_idx').on(table.businessId, table.normalizedPhone),
    uniqueIndex('clients_business_email_unique')
      .on(table.businessId, table.email)
      .where(sql`email is not null and deleted_at is null`),
  ],
);

export type Client = typeof clients.$inferSelect;
export type NewClient = typeof clients.$inferInsert;
