import { z } from 'zod';
import { paginationQuerySchema } from '../../common/pagination/pagination.js';

export const createServiceSchema = z.object({
  categoryId: z.string().uuid().optional(),
  name: z.string().min(1).max(150),
  description: z.string().max(5000).optional(),
  durationMinutes: z.number().int().positive().max(24 * 60),
  bufferBeforeMinutes: z.number().int().nonnegative().max(240).optional(),
  bufferAfterMinutes: z.number().int().nonnegative().max(240).optional(),
  priceMinor: z.number().int().nonnegative(),
  salePriceMinor: z.number().int().nonnegative().optional(),
  imageUrl: z.string().url().max(512).optional(),
  isFeatured: z.boolean().optional(),
  onlineBookable: z.boolean().optional(),
});

export const updateServiceSchema = createServiceSchema.partial();

export const updateServiceStatusSchema = z.object({
  isActive: z.boolean(),
});

export const listServicesQuerySchema = paginationQuerySchema.extend({
  categoryId: z.string().uuid().optional(),
  isActive: z.coerce.boolean().optional(),
  includeDeleted: z.coerce.boolean().optional(),
  search: z.string().max(150).optional(),
});

export const createServiceCategorySchema = z.object({
  name: z.string().min(1).max(100),
  sortOrder: z.number().int().optional(),
});

export const assignStaffServicesSchema = z.object({
  staffIds: z.array(z.string().uuid()),
});

export type CreateServiceBody = z.infer<typeof createServiceSchema>;
export type UpdateServiceBody = z.infer<typeof updateServiceSchema>;
export type UpdateServiceStatusBody = z.infer<typeof updateServiceStatusSchema>;
export type ListServicesQuery = z.infer<typeof listServicesQuerySchema>;
export type CreateServiceCategoryBody = z.infer<typeof createServiceCategorySchema>;
export type AssignStaffServicesBody = z.infer<typeof assignStaffServicesSchema>;
