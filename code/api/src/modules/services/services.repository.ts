import { and, desc, eq, ilike, inArray, isNull, sql, type SQL } from 'drizzle-orm';
import type { Database } from '../../db/client.js';
import { services, serviceCategories, type Service, type NewService } from '../../db/schema/services.js';
import { staffServices } from '../../db/schema/staff.js';

export interface ServiceListFilters {
  categoryId?: string;
  isActive?: boolean;
  includeDeleted?: boolean;
  search?: string;
  offset: number;
  limit: number;
}

export class ServicesRepository {
  constructor(private readonly db: Database) {}

  async create(data: NewService): Promise<Service> {
    const [row] = await this.db.insert(services).values(data).returning();
    if (!row) throw new Error('Failed to create service');
    return row;
  }

  async findById(businessId: string, id: string): Promise<Service | undefined> {
    const [row] = await this.db
      .select()
      .from(services)
      .where(and(eq(services.businessId, businessId), eq(services.id, id), isNull(services.deletedAt)))
      .limit(1);
    return row;
  }

  async findBySlug(businessId: string, slug: string): Promise<Service | undefined> {
    const [row] = await this.db
      .select()
      .from(services)
      .where(and(eq(services.businessId, businessId), eq(services.slug, slug)))
      .limit(1);
    return row;
  }

  async list(businessId: string, filters: ServiceListFilters): Promise<{ rows: Service[]; total: number }> {
    const conditions: SQL[] = [eq(services.businessId, businessId)];
    if (!filters.includeDeleted) conditions.push(isNull(services.deletedAt));

    if (filters.categoryId) conditions.push(eq(services.categoryId, filters.categoryId));
    if (filters.isActive !== undefined) conditions.push(eq(services.isActive, filters.isActive));
    if (filters.search) conditions.push(ilike(services.name, `%${filters.search}%`));

    const where = and(...conditions);

    const [rows, countResult] = await Promise.all([
      this.db
        .select()
        .from(services)
        .where(where)
        .orderBy(desc(services.createdAt))
        .limit(filters.limit)
        .offset(filters.offset),
      this.db.select({ count: sql<number>`count(*)::int` }).from(services).where(where),
    ]);

    return { rows, total: countResult[0]?.count ?? 0 };
  }

  async listActiveByIds(businessId: string, ids: string[]): Promise<Service[]> {
    if (ids.length === 0) return [];
    return this.db
      .select()
      .from(services)
      .where(and(eq(services.businessId, businessId), isNull(services.deletedAt), inArray(services.id, ids)));
  }

  async update(businessId: string, id: string, data: Partial<NewService>): Promise<Service | undefined> {
    const [row] = await this.db
      .update(services)
      .set({ ...data, updatedAt: new Date() })
      .where(and(eq(services.businessId, businessId), eq(services.id, id), isNull(services.deletedAt)))
      .returning();
    return row;
  }

  async softDelete(businessId: string, id: string): Promise<void> {
    await this.db
      .update(services)
      .set({ deletedAt: new Date(), updatedAt: new Date() })
      .where(and(eq(services.businessId, businessId), eq(services.id, id)));
  }

  async restore(businessId: string, id: string): Promise<Service | undefined> {
    const [row] = await this.db
      .update(services)
      .set({ deletedAt: null, isActive: true, updatedAt: new Date() })
      .where(and(eq(services.businessId, businessId), eq(services.id, id)))
      .returning();
    return row;
  }

  async listCategories(businessId: string) {
    return this.db
      .select()
      .from(serviceCategories)
      .where(eq(serviceCategories.businessId, businessId))
      .orderBy(serviceCategories.sortOrder);
  }

  async createCategory(businessId: string, name: string, sortOrder = 0) {
    const [row] = await this.db
      .insert(serviceCategories)
      .values({ businessId, name, sortOrder })
      .returning();
    if (!row) throw new Error('Failed to create service category');
    return row;
  }

  async setStaffAssignments(businessId: string, serviceId: string, staffIds: string[]): Promise<void> {
    await this.db.transaction(async (tx) => {
      await tx
        .delete(staffServices)
        .where(and(eq(staffServices.businessId, businessId), eq(staffServices.serviceId, serviceId)));

      if (staffIds.length > 0) {
        await tx.insert(staffServices).values(
          staffIds.map((staffId) => ({ businessId, serviceId, staffId })),
        );
      }
    });
  }

  async getAssignedStaffIds(businessId: string, serviceId: string): Promise<string[]> {
    const rows = await this.db
      .select({ staffId: staffServices.staffId })
      .from(staffServices)
      .where(and(eq(staffServices.businessId, businessId), eq(staffServices.serviceId, serviceId)));
    return rows.map((r) => r.staffId);
  }
}
