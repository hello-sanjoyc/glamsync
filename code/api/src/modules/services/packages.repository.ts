import { and, desc, eq, inArray, sql, type SQL } from 'drizzle-orm';
import type { Database } from '../../db/client.js';
import { packages, packageItems, type Package, type NewPackage } from '../../db/schema/packages.js';

export interface PackageListFilters {
  isActive?: boolean;
  offset: number;
  limit: number;
}

export interface PackageItemInput {
  serviceId: string;
  quantity: number;
  sortOrder?: number;
}

export class PackagesRepository {
  constructor(private readonly db: Database) {}

  async create(data: NewPackage, items: PackageItemInput[]): Promise<Package> {
    return this.db.transaction(async (tx) => {
      const [row] = await tx.insert(packages).values(data).returning();
      if (!row) throw new Error('Failed to create package');

      if (items.length > 0) {
        await tx.insert(packageItems).values(
          items.map((item, index) => ({
            businessId: data.businessId as string,
            packageId: row.id,
            serviceId: item.serviceId,
            quantity: item.quantity,
            sortOrder: item.sortOrder ?? index,
          })),
        );
      }

      return row;
    });
  }

  async findById(businessId: string, id: string): Promise<Package | undefined> {
    const [row] = await this.db
      .select()
      .from(packages)
      .where(and(eq(packages.businessId, businessId), eq(packages.id, id)))
      .limit(1);
    return row;
  }

  async findBySlug(businessId: string, slug: string): Promise<Package | undefined> {
    const [row] = await this.db
      .select()
      .from(packages)
      .where(and(eq(packages.businessId, businessId), eq(packages.slug, slug)))
      .limit(1);
    return row;
  }

  async getItems(packageId: string) {
    return this.db.select().from(packageItems).where(eq(packageItems.packageId, packageId));
  }

  async getItemsForPackages(packageIds: string[]) {
    if (packageIds.length === 0) return [];
    return this.db.select().from(packageItems).where(inArray(packageItems.packageId, packageIds));
  }

  async list(businessId: string, filters: PackageListFilters): Promise<{ rows: Package[]; total: number }> {
    const conditions: SQL[] = [eq(packages.businessId, businessId)];
    if (filters.isActive !== undefined) conditions.push(eq(packages.isActive, filters.isActive));
    const where = and(...conditions);

    const [rows, countResult] = await Promise.all([
      this.db
        .select()
        .from(packages)
        .where(where)
        .orderBy(desc(packages.createdAt))
        .limit(filters.limit)
        .offset(filters.offset),
      this.db.select({ count: sql<number>`count(*)::int` }).from(packages).where(where),
    ]);

    return { rows, total: countResult[0]?.count ?? 0 };
  }

  async update(
    businessId: string,
    id: string,
    data: Partial<NewPackage>,
    items?: PackageItemInput[],
  ): Promise<Package | undefined> {
    return this.db.transaction(async (tx) => {
      const [row] = await tx
        .update(packages)
        .set({ ...data, updatedAt: new Date() })
        .where(and(eq(packages.businessId, businessId), eq(packages.id, id)))
        .returning();

      if (!row) return undefined;

      if (items) {
        await tx.delete(packageItems).where(eq(packageItems.packageId, id));
        if (items.length > 0) {
          await tx.insert(packageItems).values(
            items.map((item, index) => ({
              businessId,
              packageId: id,
              serviceId: item.serviceId,
              quantity: item.quantity,
              sortOrder: item.sortOrder ?? index,
            })),
          );
        }
      }

      return row;
    });
  }

  async remove(businessId: string, id: string): Promise<void> {
    await this.db.delete(packages).where(and(eq(packages.businessId, businessId), eq(packages.id, id)));
  }
}
