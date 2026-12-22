import { z } from 'zod';
import { PAGINATION_DEFAULTS } from '../../config/constants.js';

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(PAGINATION_DEFAULTS.PAGE),
  limit: z.coerce
    .number()
    .int()
    .positive()
    .max(PAGINATION_DEFAULTS.MAX_LIMIT)
    .default(PAGINATION_DEFAULTS.LIMIT),
});

export type PaginationQuery = z.infer<typeof paginationQuerySchema>;

export function paginationToOffsetLimit(query: PaginationQuery): { offset: number; limit: number } {
  return {
    offset: (query.page - 1) * query.limit,
    limit: query.limit,
  };
}
