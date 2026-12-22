import { z } from 'zod';
import { paginationQuerySchema } from '../../common/pagination/pagination.js';

export const packageItemSchema = z.object({
  serviceId: z.string().uuid(),
  quantity: z.number().int().positive().default(1),
  sortOrder: z.number().int().optional(),
});

export const createPackageSchema = z.object({
  name: z.string().min(1).max(150),
  description: z.string().max(5000).optional(),
  priceMinor: z.number().int().nonnegative(),
  salePriceMinor: z.number().int().nonnegative().optional(),
  validityDays: z.number().int().positive().optional(),
  imageUrl: z.string().url().max(512).optional(),
  items: z.array(packageItemSchema).min(1),
});

export const updatePackageSchema = createPackageSchema.partial();

export const listPackagesQuerySchema = paginationQuerySchema.extend({
  isActive: z.coerce.boolean().optional(),
});

export type CreatePackageBody = z.infer<typeof createPackageSchema>;
export type UpdatePackageBody = z.infer<typeof updatePackageSchema>;
export type ListPackagesQuery = z.infer<typeof listPackagesQuerySchema>;
