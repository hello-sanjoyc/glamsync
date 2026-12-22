import { pgTable, uuid, varchar, timestamp, text, uniqueIndex, index } from 'drizzle-orm/pg-core';
import { users } from './users.js';
import { countries } from './countries.js';

export const businesses = pgTable(
  'businesses',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    ownerUserId: uuid('owner_user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'restrict' }),
    name: varchar('name', { length: 150 }).notNull(),
    slug: varchar('slug', { length: 150 }).notNull(),
    businessType: varchar('business_type', { length: 50 }).notNull().default('salon'),
    email: varchar('email', { length: 255 }),
    phone: varchar('phone', { length: 32 }),
    logoUrl: varchar('logo_url', { length: 512 }),
    coverImageUrl: varchar('cover_image_url', { length: 512 }),
    description: text('description'),
    address: text('address'),
    city: varchar('city', { length: 100 }),
    state: varchar('state', { length: 100 }),
    countryId: uuid('country_id').references(() => countries.id, { onDelete: 'set null' }),
    postalCode: varchar('postal_code', { length: 20 }),
    timezone: varchar('timezone', { length: 64 }).notNull().default('Asia/Kolkata'),
    currency: varchar('currency', { length: 8 }).notNull().default('INR'),
    taxRegistrationNumber: varchar('tax_registration_number', { length: 64 }),
    status: varchar('status', { length: 20 }).notNull().default('active'),
    onboardingCompletedAt: timestamp('onboarding_completed_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('businesses_slug_unique').on(table.slug),
    index('businesses_owner_user_id_idx').on(table.ownerUserId),
    index('businesses_status_idx').on(table.status),
  ],
);

export type Business = typeof businesses.$inferSelect;
export type NewBusiness = typeof businesses.$inferInsert;
