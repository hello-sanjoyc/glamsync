import { pgTable, uuid, varchar, index } from 'drizzle-orm/pg-core';
import { countries } from './countries.js';

export const states = pgTable(
  'states',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    name: varchar('name', { length: 100 }).notNull(),
    countryId: uuid('country_id')
      .notNull()
      .references(() => countries.id, { onDelete: 'cascade' }),
  },
  (table) => [index('states_country_id_idx').on(table.countryId)],
);

export type State = typeof states.$inferSelect;
export type NewState = typeof states.$inferInsert;
