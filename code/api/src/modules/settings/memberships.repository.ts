import { and, eq } from 'drizzle-orm';
import type { Database, Executor } from '../../db/client.js';
import {
  businessMemberships,
  type BusinessMembership,
  type NewBusinessMembership,
} from '../../db/schema/memberships.js';
import { businesses, type Business } from '../../db/schema/businesses.js';
import { roles } from '../../db/schema/roles.js';

export interface MembershipWithBusiness extends BusinessMembership {
  business: Business;
  roleCode: string;
}

export class MembershipsRepository {
  constructor(private readonly db: Database) {}

  async create(data: NewBusinessMembership, executor: Executor = this.db): Promise<BusinessMembership> {
    const [row] = await executor.insert(businessMemberships).values(data).returning();
    if (!row) {
      throw new Error('Failed to create membership');
    }
    return row;
  }

  async findActive(businessId: string, userId: string): Promise<BusinessMembership | undefined> {
    const [row] = await this.db
      .select()
      .from(businessMemberships)
      .where(
        and(
          eq(businessMemberships.businessId, businessId),
          eq(businessMemberships.userId, userId),
          eq(businessMemberships.membershipStatus, 'active'),
        ),
      )
      .limit(1);
    return row;
  }

  async findActiveWithRole(
    businessId: string,
    userId: string,
  ): Promise<(BusinessMembership & { roleCode: string }) | undefined> {
    const [row] = await this.db
      .select({
        membership: businessMemberships,
        roleCode: roles.code,
      })
      .from(businessMemberships)
      .innerJoin(roles, eq(roles.id, businessMemberships.roleId))
      .where(
        and(
          eq(businessMemberships.businessId, businessId),
          eq(businessMemberships.userId, userId),
          eq(businessMemberships.membershipStatus, 'active'),
        ),
      )
      .limit(1);
    if (!row) return undefined;
    return { ...row.membership, roleCode: row.roleCode };
  }

  async listForUser(userId: string): Promise<MembershipWithBusiness[]> {
    const rows = await this.db
      .select({
        membership: businessMemberships,
        business: businesses,
        roleCode: roles.code,
      })
      .from(businessMemberships)
      .innerJoin(businesses, eq(businesses.id, businessMemberships.businessId))
      .innerJoin(roles, eq(roles.id, businessMemberships.roleId))
      .where(and(eq(businessMemberships.userId, userId), eq(businessMemberships.membershipStatus, 'active')));

    return rows.map((r) => ({ ...r.membership, business: r.business, roleCode: r.roleCode }));
  }
}
