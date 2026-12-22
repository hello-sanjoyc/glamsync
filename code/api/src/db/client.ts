import { drizzle } from 'drizzle-orm/node-postgres';
import type { PgTransaction } from 'drizzle-orm/pg-core';
import type { NodePgQueryResultHKT } from 'drizzle-orm/node-postgres';
import type { ExtractTablesWithRelations } from 'drizzle-orm';
import { pgPool } from '../config/database.js';
import * as schema from './schema/index.js';

export const db = drizzle(pgPool, { schema });

export type Database = typeof db;

type Transaction = PgTransaction<
  NodePgQueryResultHKT,
  typeof schema,
  ExtractTablesWithRelations<typeof schema>
>;

/**
 * Accepted by repository methods that may run either against the shared
 * pooled connection or inside an open db.transaction() callback.
 */
export type Executor = Database | Transaction;
