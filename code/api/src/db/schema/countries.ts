import { pgTable, uuid, varchar, uniqueIndex } from 'drizzle-orm/pg-core';

export const countries = pgTable(
  'countries',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    name: varchar('name', { length: 100 }).notNull(),
    isoCode: varchar('iso_code', { length: 2 }).notNull(),
    dialCode: varchar('dial_code', { length: 8 }),
    currencyCode: varchar('currency_code', { length: 8 }),
    timezoneDefault: varchar('timezone_default', { length: 64 }),
  },
  (table) => [uniqueIndex('countries_iso_code_unique').on(table.isoCode)],
);

export type Country = typeof countries.$inferSelect;
export type NewCountry = typeof countries.$inferInsert;
