import { z } from 'zod';

export const availableSlotsQuerySchema = z.object({
  staffId: z.string().uuid(),
  serviceId: z.string().uuid().optional(),
  packageId: z.string().uuid().optional(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export type AvailableSlotsQuery = z.infer<typeof availableSlotsQuerySchema>;
