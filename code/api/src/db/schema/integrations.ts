import { pgTable, uuid, varchar, timestamp, text, boolean, index, uniqueIndex } from 'drizzle-orm/pg-core';
import { businesses } from './businesses.js';

export const integrationCredentials = pgTable(
  'integration_credentials',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    businessId: uuid('business_id')
      .notNull()
      .references(() => businesses.id, { onDelete: 'cascade' }),
    provider: varchar('provider', { length: 30 }).notNull(),
    encryptedPayload: text('encrypted_payload').notNull(),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('integration_credentials_business_provider_unique').on(
      table.businessId,
      table.provider,
    ),
    index('integration_credentials_business_id_idx').on(table.businessId),
  ],
);

export type IntegrationCredential = typeof integrationCredentials.$inferSelect;
