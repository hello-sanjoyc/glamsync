import { eq } from 'drizzle-orm';
import type { Database, Executor } from '../../../db/client.js';
import { publicBookingTokens, type PublicBookingToken } from '../../../db/schema/public-booking.js';

export class PublicBookingTokensRepository {
  constructor(private readonly db: Database) {}

  async create(
    data: { businessId: string; appointmentId: string; reference: string; tokenHash: string; expiresAt: Date },
    executor: Executor = this.db,
  ): Promise<PublicBookingToken> {
    const [row] = await executor.insert(publicBookingTokens).values(data).returning();
    if (!row) throw new Error('Failed to create public booking token');
    return row;
  }

  async findByReference(reference: string): Promise<PublicBookingToken | undefined> {
    const [row] = await this.db
      .select()
      .from(publicBookingTokens)
      .where(eq(publicBookingTokens.reference, reference))
      .limit(1);
    return row;
  }

  async findValidByReferenceAndHash(reference: string, tokenHash: string): Promise<PublicBookingToken | undefined> {
    const [row] = await this.db
      .select()
      .from(publicBookingTokens)
      .where(eq(publicBookingTokens.reference, reference))
      .limit(1);
    if (!row) return undefined;
    if (row.tokenHash !== tokenHash) return undefined;
    if (row.expiresAt.getTime() < Date.now()) return undefined;
    return row;
  }
}
