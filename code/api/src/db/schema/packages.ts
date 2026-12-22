import { pgTable, uuid, varchar, timestamp, text, integer, boolean, index, uniqueIndex } from 'drizzle-orm/pg-core';
import { businesses } from './businesses.js';
import { services } from './services.js';

export const packages = pgTable(
  'packages',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    businessId: uuid('business_id')
      .notNull()
      .references(() => businesses.id, { onDelete: 'cascade' }),
    name: varchar('name', { length: 150 }).notNull(),
    slug: varchar('slug', { length: 170 }).notNull(),
    description: text('description'),
    priceMinor: integer('price_minor').notNull(),
    salePriceMinor: integer('sale_price_minor'),
    validityDays: integer('validity_days'),
    imageUrl: varchar('image_url', { length: 512 }),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('packages_business_slug_unique').on(table.businessId, table.slug),
    index('packages_business_id_idx').on(table.businessId),
  ],
);

export const packageItems = pgTable(
  'package_items',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    businessId: uuid('business_id')
      .notNull()
      .references(() => businesses.id, { onDelete: 'cascade' }),
    packageId: uuid('package_id')
      .notNull()
      .references(() => packages.id, { onDelete: 'cascade' }),
    serviceId: uuid('service_id')
      .notNull()
      .references(() => services.id, { onDelete: 'cascade' }),
    quantity: integer('quantity').notNull().default(1),
    sortOrder: integer('sort_order').notNull().default(0),
  },
  (table) => [index('package_items_package_id_idx').on(table.packageId)],
);

export type Package = typeof packages.$inferSelect;
export type NewPackage = typeof packages.$inferInsert;
export type PackageItem = typeof packageItems.$inferSelect;
