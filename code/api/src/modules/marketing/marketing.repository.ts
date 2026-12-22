import { eq, desc } from 'drizzle-orm';
import type { Database } from '../../db/client.js';
import {
  marketingCampaigns,
  type MarketingCampaign,
  type NewMarketingCampaign,
} from '../../db/schema/marketing.js';

export class MarketingRepository {
  constructor(private readonly db: Database) {}

  async list(businessId: string): Promise<MarketingCampaign[]> {
    return this.db
      .select()
      .from(marketingCampaigns)
      .where(eq(marketingCampaigns.businessId, businessId))
      .orderBy(desc(marketingCampaigns.createdAt));
  }

  async findById(businessId: string, id: string): Promise<MarketingCampaign | undefined> {
    const [row] = await this.db
      .select()
      .from(marketingCampaigns)
      .where(eq(marketingCampaigns.id, id))
      .limit(1);
    return row?.businessId === businessId ? row : undefined;
  }

  async create(data: NewMarketingCampaign): Promise<MarketingCampaign> {
    const [row] = await this.db.insert(marketingCampaigns).values(data).returning();
    if (!row) throw new Error('Failed to create campaign');
    return row;
  }

  async update(
    businessId: string,
    id: string,
    data: Partial<NewMarketingCampaign>,
  ): Promise<MarketingCampaign | undefined> {
    const [row] = await this.db
      .update(marketingCampaigns)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(marketingCampaigns.id, id))
      .returning();
    return row?.businessId === businessId ? row : undefined;
  }

  async remove(businessId: string, id: string): Promise<void> {
    await this.db
      .delete(marketingCampaigns)
      .where(eq(marketingCampaigns.id, id));
    void businessId;
  }
}
