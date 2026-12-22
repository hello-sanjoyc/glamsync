import { z } from 'zod';
import { paginationQuerySchema } from '../../common/pagination/pagination.js';

export const createClientSchema = z.object({
  fullName: z.string().min(1).max(150),
  email: z.string().email().max(255).optional(),
  phone: z.string().min(4).max(32).optional(),
  countryCode: z.string().max(8).optional(),
  addressLine1: z.string().max(255).optional(),
  city: z.string().max(100).optional(),
  state: z.string().max(100).optional(),
  postalCode: z.string().max(20).optional(),
  dateOfBirth: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  anniversaryDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  gender: z.enum(['male', 'female', 'other', 'undisclosed']).optional(),
  preferredContactChannel: z.enum(['email', 'sms', 'whatsapp', 'phone']).optional(),
  notes: z.string().max(5000).optional(),
  preferences: z.record(z.string(), z.unknown()).optional(),
  allergies: z.string().max(2000).optional(),
  tags: z.array(z.string().max(50)).max(20).optional(),
});

export const updateClientSchema = createClientSchema.partial();

export const listClientsQuerySchema = paginationQuerySchema.extend({
  search: z.string().max(150).optional(),
  tag: z.string().max(50).optional(),
  segment: z.enum(['vip', 'new', 'returning', 'inactive']).optional(),
});

export type CreateClientBody = z.infer<typeof createClientSchema>;
export type UpdateClientBody = z.infer<typeof updateClientSchema>;
export type ListClientsQuery = z.infer<typeof listClientsQuerySchema>;
