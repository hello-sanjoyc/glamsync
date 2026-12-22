import { eq, desc, avg, count } from 'drizzle-orm';
import type { Database } from '../../db/client.js';
import { reviews, type Review, type NewReview } from '../../db/schema/reviews.js';

export class ReviewsRepository {
  constructor(private readonly db: Database) {}

  async list(businessId: string): Promise<Review[]> {
    return this.db
      .select()
      .from(reviews)
      .where(eq(reviews.businessId, businessId))
      .orderBy(desc(reviews.createdAt));
  }

  async findById(businessId: string, id: string): Promise<Review | undefined> {
    const [row] = await this.db
      .select()
      .from(reviews)
      .where(eq(reviews.id, id))
      .limit(1);
    return row?.businessId === businessId ? row : undefined;
  }

  async create(data: NewReview): Promise<Review> {
    const [row] = await this.db.insert(reviews).values(data).returning();
    if (!row) throw new Error('Failed to create review');
    return row;
  }

  async reply(businessId: string, id: string, businessReply: string): Promise<Review | undefined> {
    const [row] = await this.db
      .update(reviews)
      .set({ businessReply, repliedAt: new Date() })
      .where(eq(reviews.id, id))
      .returning();
    return row?.businessId === businessId ? row : undefined;
  }

  async summary(businessId: string): Promise<{ averageRating: number; totalCount: number }> {
    const [row] = await this.db
      .select({
        averageRating: avg(reviews.rating),
        totalCount: count(reviews.id),
      })
      .from(reviews)
      .where(eq(reviews.businessId, businessId));
    return {
      averageRating: Number(row?.averageRating ?? 0),
      totalCount: Number(row?.totalCount ?? 0),
    };
  }
}
