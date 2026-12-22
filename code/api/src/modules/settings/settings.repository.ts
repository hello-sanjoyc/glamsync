import { eq } from 'drizzle-orm';
import type { Database } from '../../db/client.js';
import { businessSettings, type BusinessSettings, type NewBusinessSettings } from '../../db/schema/settings.js';
import { businessSubscriptions, plans } from '../../db/schema/subscriptions.js';

export class SettingsRepository {
  constructor(private readonly db: Database) {}

  async getForBusiness(businessId: string): Promise<BusinessSettings | undefined> {
    const [row] = await this.db
      .select()
      .from(businessSettings)
      .where(eq(businessSettings.businessId, businessId))
      .limit(1);
    return row;
  }

  async upsert(businessId: string, data: Partial<NewBusinessSettings>): Promise<BusinessSettings> {
    const [row] = await this.db
      .insert(businessSettings)
      .values({ businessId, ...data })
      .onConflictDoUpdate({
        target: businessSettings.businessId,
        set: { ...data, updatedAt: new Date() },
      })
      .returning();
    if (!row) throw new Error('Failed to upsert business settings');
    return row;
  }

  async getSubscription(businessId: string) {
    const [row] = await this.db
      .select({
        id: businessSubscriptions.id,
        status: businessSubscriptions.status,
        startedAt: businessSubscriptions.startedAt,
        currentPeriodEnd: businessSubscriptions.currentPeriodEnd,
        planName: plans.name,
        planCode: plans.code,
        priceMinor: plans.priceMinor,
        currency: plans.currency,
        billingPeriod: plans.billingPeriod,
      })
      .from(businessSubscriptions)
      .innerJoin(plans, eq(businessSubscriptions.planId, plans.id))
      .where(eq(businessSubscriptions.businessId, businessId))
      .limit(1);
    return row ?? null;
  }
}
