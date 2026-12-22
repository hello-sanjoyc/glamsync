import { db } from '../../db/client.js';
import { ServicesRepository } from './services.repository.js';
import { slugify, generateSuffix } from '../../common/utils/slug.js';
import { AppError } from '../../common/errors/app-error.js';
import { ERROR_CODES } from '../../common/errors/error-codes.js';
import type {
  CreateServiceBody,
  UpdateServiceBody,
  ListServicesQuery,
  CreateServiceCategoryBody,
} from './services.schema.js';
import type { Service } from '../../db/schema/services.js';

export class ServicesService {
  private readonly repo = new ServicesRepository(db);

  async create(businessId: string, input: CreateServiceBody): Promise<Service> {
    const baseSlug = slugify(input.name) || 'service';
    let slug = baseSlug;
    let attempt = 0;
    while (await this.repo.findBySlug(businessId, slug)) {
      attempt += 1;
      slug = `${baseSlug}-${generateSuffix(4)}`;
      if (attempt > 5) break;
    }

    return this.repo.create({
      businessId,
      categoryId: input.categoryId,
      name: input.name,
      slug,
      description: input.description,
      durationMinutes: input.durationMinutes,
      bufferBeforeMinutes: input.bufferBeforeMinutes ?? 0,
      bufferAfterMinutes: input.bufferAfterMinutes ?? 0,
      priceMinor: input.priceMinor,
      salePriceMinor: input.salePriceMinor,
      imageUrl: input.imageUrl,
      isFeatured: input.isFeatured ?? false,
      onlineBookable: input.onlineBookable ?? true,
    });
  }

  async get(businessId: string, id: string): Promise<Service> {
    const service = await this.repo.findById(businessId, id);
    if (!service) throw AppError.notFound(ERROR_CODES.SERVICE_NOT_FOUND, 'Service not found');
    return service;
  }

  async list(businessId: string, query: ListServicesQuery) {
    const offset = (query.page - 1) * query.limit;
    const { rows, total } = await this.repo.list(businessId, {
      categoryId: query.categoryId,
      isActive: query.isActive,
      includeDeleted: query.includeDeleted,
      search: query.search,
      offset,
      limit: query.limit,
    });
    return { rows, total, page: query.page, limit: query.limit };
  }

  async update(businessId: string, id: string, input: UpdateServiceBody): Promise<Service> {
    await this.get(businessId, id);
    const updated = await this.repo.update(businessId, id, input);
    if (!updated) throw AppError.notFound(ERROR_CODES.SERVICE_NOT_FOUND, 'Service not found');
    return updated;
  }

  async updateStatus(businessId: string, id: string, isActive: boolean): Promise<Service> {
    await this.get(businessId, id);
    const updated = await this.repo.update(businessId, id, { isActive });
    if (!updated) throw AppError.notFound(ERROR_CODES.SERVICE_NOT_FOUND, 'Service not found');
    return updated;
  }

  async remove(businessId: string, id: string): Promise<void> {
    await this.get(businessId, id);
    await this.repo.softDelete(businessId, id);
  }

  async restore(businessId: string, id: string): Promise<Service> {
    const restored = await this.repo.restore(businessId, id);
    if (!restored) throw AppError.notFound(ERROR_CODES.SERVICE_NOT_FOUND, 'Service not found');
    return restored;
  }

  async listCategories(businessId: string) {
    return this.repo.listCategories(businessId);
  }

  async createCategory(businessId: string, input: CreateServiceCategoryBody) {
    return this.repo.createCategory(businessId, input.name, input.sortOrder ?? 0);
  }

  async assignStaff(businessId: string, serviceId: string, staffIds: string[]): Promise<void> {
    await this.get(businessId, serviceId);
    await this.repo.setStaffAssignments(businessId, serviceId, staffIds);
  }

  async getAssignedStaff(businessId: string, serviceId: string): Promise<string[]> {
    await this.get(businessId, serviceId);
    return this.repo.getAssignedStaffIds(businessId, serviceId);
  }
}
