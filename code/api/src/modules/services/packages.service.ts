import { db } from '../../db/client.js';
import { PackagesRepository } from './packages.repository.js';
import { slugify, generateSuffix } from '../../common/utils/slug.js';
import { AppError } from '../../common/errors/app-error.js';
import { ERROR_CODES } from '../../common/errors/error-codes.js';
import type { CreatePackageBody, UpdatePackageBody, ListPackagesQuery } from './packages.schema.js';
import type { Package } from '../../db/schema/packages.js';

export class PackagesService {
  private readonly repo = new PackagesRepository(db);

  async create(businessId: string, input: CreatePackageBody): Promise<Package> {
    const baseSlug = slugify(input.name) || 'package';
    let slug = baseSlug;
    let attempt = 0;
    while (await this.repo.findBySlug(businessId, slug)) {
      attempt += 1;
      slug = `${baseSlug}-${generateSuffix(4)}`;
      if (attempt > 5) break;
    }

    return this.repo.create(
      {
        businessId,
        name: input.name,
        slug,
        description: input.description,
        priceMinor: input.priceMinor,
        salePriceMinor: input.salePriceMinor,
        validityDays: input.validityDays,
        imageUrl: input.imageUrl,
      },
      input.items,
    );
  }

  async get(businessId: string, id: string) {
    const pkg = await this.repo.findById(businessId, id);
    if (!pkg) throw AppError.notFound(ERROR_CODES.PACKAGE_NOT_FOUND, 'Package not found');
    const items = await this.repo.getItems(id);
    return { ...pkg, items };
  }

  async list(businessId: string, query: ListPackagesQuery) {
    const offset = (query.page - 1) * query.limit;
    const { rows, total } = await this.repo.list(businessId, { isActive: query.isActive, offset, limit: query.limit });

    const allItems = await this.repo.getItemsForPackages(rows.map((row) => row.id));
    const itemsByPackageId = new Map<string, typeof allItems>();
    for (const item of allItems) {
      const existing = itemsByPackageId.get(item.packageId) ?? [];
      existing.push(item);
      itemsByPackageId.set(item.packageId, existing);
    }

    const rowsWithItems = rows.map((row) => ({ ...row, items: itemsByPackageId.get(row.id) ?? [] }));

    return { rows: rowsWithItems, total, page: query.page, limit: query.limit };
  }

  async update(businessId: string, id: string, input: UpdatePackageBody): Promise<Package> {
    const existing = await this.repo.findById(businessId, id);
    if (!existing) throw AppError.notFound(ERROR_CODES.PACKAGE_NOT_FOUND, 'Package not found');

    const updated = await this.repo.update(
      businessId,
      id,
      {
        name: input.name,
        description: input.description,
        priceMinor: input.priceMinor,
        salePriceMinor: input.salePriceMinor,
        validityDays: input.validityDays,
        imageUrl: input.imageUrl,
      },
      input.items,
    );
    if (!updated) throw AppError.notFound(ERROR_CODES.NOT_FOUND, 'Package not found');
    return updated;
  }

  async remove(businessId: string, id: string): Promise<void> {
    const existing = await this.repo.findById(businessId, id);
    if (!existing) throw AppError.notFound(ERROR_CODES.PACKAGE_NOT_FOUND, 'Package not found');
    await this.repo.remove(businessId, id);
  }
}
