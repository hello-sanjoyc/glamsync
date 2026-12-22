import { and, eq, isNull } from 'drizzle-orm';
import type { Database, Executor } from '../../db/client.js';
import { authSessions, type AuthSession, type NewAuthSession } from '../../db/schema/auth-sessions.js';

export class SessionsRepository {
  constructor(private readonly db: Database) {}

  async create(data: NewAuthSession, executor: Executor = this.db): Promise<AuthSession> {
    const [row] = await executor.insert(authSessions).values(data).returning();
    if (!row) {
      throw new Error('Failed to create session');
    }
    return row;
  }

  async findById(id: string): Promise<AuthSession | undefined> {
    const [row] = await this.db.select().from(authSessions).where(eq(authSessions.id, id)).limit(1);
    return row;
  }

  async findByRefreshTokenHash(refreshTokenHash: string): Promise<AuthSession | undefined> {
    const [row] = await this.db
      .select()
      .from(authSessions)
      .where(eq(authSessions.refreshTokenHash, refreshTokenHash))
      .limit(1);
    return row;
  }

  async findActiveById(id: string): Promise<AuthSession | undefined> {
    const [row] = await this.db
      .select()
      .from(authSessions)
      .where(and(eq(authSessions.id, id), isNull(authSessions.revokedAt)))
      .limit(1);
    return row;
  }

  async listActiveForUser(userId: string): Promise<AuthSession[]> {
    return this.db
      .select()
      .from(authSessions)
      .where(and(eq(authSessions.userId, userId), isNull(authSessions.revokedAt)));
  }

  async revokeById(id: string, executor: Executor = this.db): Promise<void> {
    await executor.update(authSessions).set({ revokedAt: new Date() }).where(eq(authSessions.id, id));
  }

  async revokeFamily(tokenFamilyId: string, executor: Executor = this.db): Promise<void> {
    await executor
      .update(authSessions)
      .set({ revokedAt: new Date() })
      .where(and(eq(authSessions.tokenFamilyId, tokenFamilyId), isNull(authSessions.revokedAt)));
  }

  async revokeAllForUser(userId: string, executor: Executor = this.db): Promise<void> {
    await executor
      .update(authSessions)
      .set({ revokedAt: new Date() })
      .where(and(eq(authSessions.userId, userId), isNull(authSessions.revokedAt)));
  }
}
