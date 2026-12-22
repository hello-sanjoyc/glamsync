import { and, eq, isNull } from 'drizzle-orm';
import type { Database } from '../../db/client.js';
import {
  verificationTokens,
  type VerificationToken,
  type NewVerificationToken,
} from '../../db/schema/verification-tokens.js';

export class VerificationTokensRepository {
  constructor(private readonly db: Database) {}

  async create(data: NewVerificationToken): Promise<VerificationToken> {
    const [row] = await this.db.insert(verificationTokens).values(data).returning();
    if (!row) {
      throw new Error('Failed to create verification token');
    }
    return row;
  }

  async findValidByHash(tokenHash: string, purpose: string): Promise<VerificationToken | undefined> {
    const [row] = await this.db
      .select()
      .from(verificationTokens)
      .where(
        and(
          eq(verificationTokens.tokenHash, tokenHash),
          eq(verificationTokens.purpose, purpose),
          isNull(verificationTokens.usedAt),
        ),
      )
      .limit(1);
    return row;
  }

  async markUsed(id: string): Promise<void> {
    await this.db.update(verificationTokens).set({ usedAt: new Date() }).where(eq(verificationTokens.id, id));
  }
}
