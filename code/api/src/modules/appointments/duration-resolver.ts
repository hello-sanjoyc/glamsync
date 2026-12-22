import { db } from '../../db/client.js';
import { ServicesRepository } from '../services/services.repository.js';
import { PackagesRepository } from '../services/packages.repository.js';
import { AppError } from '../../common/errors/app-error.js';
import { ERROR_CODES } from '../../common/errors/error-codes.js';

export interface ResolvedDuration {
  durationMinutes: number;
  bufferBeforeMinutes: number;
  bufferAfterMinutes: number;
}

const servicesRepo = new ServicesRepository(db);
const packagesRepo = new PackagesRepository(db);

export async function resolveDuration(
  businessId: string,
  options: { serviceId?: string; packageId?: string },
): Promise<ResolvedDuration> {
  if (options.serviceId) {
    const service = await servicesRepo.findById(businessId, options.serviceId);
    if (!service || !service.isActive) {
      throw AppError.notFound(ERROR_CODES.SERVICE_NOT_FOUND, 'Service not found or inactive');
    }
    return {
      durationMinutes: service.durationMinutes,
      bufferBeforeMinutes: service.bufferBeforeMinutes,
      bufferAfterMinutes: service.bufferAfterMinutes,
    };
  }

  if (options.packageId) {
    const pkg = await packagesRepo.findById(businessId, options.packageId);
    if (!pkg || !pkg.isActive) {
      throw AppError.notFound(ERROR_CODES.PACKAGE_NOT_FOUND, 'Package not found or inactive');
    }
    const items = await packagesRepo.getItems(pkg.id);
    let totalDuration = 0;
    for (const item of items) {
      const service = await servicesRepo.findById(businessId, item.serviceId);
      if (service) totalDuration += service.durationMinutes * item.quantity;
    }
    return { durationMinutes: totalDuration, bufferBeforeMinutes: 0, bufferAfterMinutes: 0 };
  }

  throw AppError.badRequest(ERROR_CODES.VALIDATION_ERROR, 'Either serviceId or packageId must be provided');
}
