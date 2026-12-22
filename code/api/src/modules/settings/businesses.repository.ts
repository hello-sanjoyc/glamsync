import { eq } from 'drizzle-orm';
import type { Database, Executor } from '../../db/client.js';
import { businesses, type Business, type NewBusiness } from '../../db/schema/businesses.js';

export class BusinessesRepository {
  constructor(private readonly db: Database) {}

  async create(data: NewBusiness, executor: Executor = this.db): Promise<Business> {
    const [row] = await executor.insert(businesses).values(data).returning();
    if (!row) {
      throw new Error('Failed to create business');
    }
    return row;
  }

  async findById(id: string): Promise<Business | undefined> {
    const [row] = await this.db.select().from(businesses).where(eq(businesses.id, id)).limit(1);
    return row;
  }

  async findBySlug(slug: string): Promise<Business | undefined> {
    const [row] = await this.db.select().from(businesses).where(eq(businesses.slug, slug)).limit(1);
    return row;
  }

  async update(
    id: string,
    data: Partial<NewBusiness>,
    executor: Executor = this.db,
  ): Promise<Business | undefined> {
    const [row] = await executor
      .update(businesses)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(businesses.id, id))
      .returning();
    return row;
  }

  async markOnboardingComplete(id: string, executor: Executor = this.db): Promise<void> {
    await executor
      .update(businesses)
      .set({ onboardingCompletedAt: new Date(), updatedAt: new Date() })
      .where(eq(businesses.id, id));
  }
}
