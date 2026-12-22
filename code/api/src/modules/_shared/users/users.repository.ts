import { eq, sql } from 'drizzle-orm';
import type { Database, Executor } from '../../../db/client.js';
import { users, type NewUser, type User } from '../../../db/schema/users.js';

export class UsersRepository {
  constructor(private readonly db: Database) {}

  async findByEmail(email: string): Promise<User | undefined> {
    const [row] = await this.db
      .select()
      .from(users)
      .where(sql`lower(${users.email}) = lower(${email})`)
      .limit(1);
    return row;
  }

  async findById(id: string): Promise<User | undefined> {
    const [row] = await this.db.select().from(users).where(eq(users.id, id)).limit(1);
    return row;
  }

  async create(data: NewUser, executor: Executor = this.db): Promise<User> {
    const [row] = await executor.insert(users).values(data).returning();
    if (!row) {
      throw new Error('Failed to create user');
    }
    return row;
  }

  async update(userId: string, data: Partial<NewUser>, executor: Executor = this.db): Promise<void> {
    await executor.update(users).set({ ...data, updatedAt: new Date() }).where(eq(users.id, userId));
  }

  async updateLastLogin(userId: string, executor: Executor = this.db): Promise<void> {
    await executor.update(users).set({ lastLoginAt: new Date() }).where(eq(users.id, userId));
  }

  async findByGoogleId(googleId: string): Promise<User | undefined> {
    const [row] = await this.db.select().from(users).where(eq(users.googleId, googleId)).limit(1);
    return row;
  }

  async updatePasswordHash(userId: string, passwordHash: string): Promise<void> {
    await this.db.update(users).set({ passwordHash, updatedAt: new Date() }).where(eq(users.id, userId));
  }

  async linkGoogleId(userId: string, googleId: string): Promise<void> {
    await this.db.update(users).set({ googleId, updatedAt: new Date() }).where(eq(users.id, userId));
  }

  async markEmailVerified(userId: string): Promise<void> {
    await this.db
      .update(users)
      .set({ emailVerifiedAt: new Date(), updatedAt: new Date() })
      .where(eq(users.id, userId));
  }
}
