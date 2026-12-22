import { z } from 'zod';
import { paginationQuerySchema } from '../../common/pagination/pagination.js';
import { optionalBody } from '../../common/schemas/optional-body.js';
import { APPOINTMENT_STATUSES } from '../../config/constants.js';

export const appointmentItemInputSchema = z
  .object({
    serviceId: z.string().uuid().optional(),
    packageId: z.string().uuid().optional(),
    quantity: z.number().int().positive().default(1),
    staffId: z.string().uuid().optional(),
  })
  .refine((v) => Boolean(v.serviceId) !== Boolean(v.packageId), {
    message: 'Exactly one of serviceId or packageId must be provided',
  });

export const createAppointmentSchema = z.object({
  clientId: z.string().uuid(),
  startAt: z.string().datetime(),
  items: z.array(appointmentItemInputSchema).min(1),
  location: z.string().max(500).optional(),
  customerNotes: z.string().max(2000).optional(),
  internalNotes: z.string().max(2000).optional(),
  source: z.enum(['dashboard', 'public', 'walk_in']).optional(),
  couponCode: z.string().max(50).optional(),
});

export const updateAppointmentSchema = z.object({
  customerNotes: z.string().max(2000).optional(),
  internalNotes: z.string().max(2000).optional(),
});

export const updateStatusSchema = z.object({
  status: z.enum(APPOINTMENT_STATUSES),
  reason: z.string().max(500).optional(),
});

export const rescheduleAppointmentSchema = z.object({
  startAt: z.string().datetime(),
  reason: z.string().max(500).optional(),
});

export const cancelAppointmentSchema = optionalBody({
  reason: z.string().max(500).optional(),
});

export const listAppointmentsQuerySchema = paginationQuerySchema.extend({
  status: z.enum(APPOINTMENT_STATUSES).optional(),
  staffId: z.string().uuid().optional(),
  serviceId: z.string().uuid().optional(),
  clientId: z.string().uuid().optional(),
  paymentStatus: z.string().max(20).optional(),
  dateFrom: z.string().datetime().optional(),
  dateTo: z.string().datetime().optional(),
  keyword: z.string().max(150).optional(),
});

export type AppointmentItemInput = z.infer<typeof appointmentItemInputSchema>;
export type CreateAppointmentBody = z.infer<typeof createAppointmentSchema>;
export type UpdateAppointmentBody = z.infer<typeof updateAppointmentSchema>;
export type UpdateStatusBody = z.infer<typeof updateStatusSchema>;
export type RescheduleAppointmentBody = z.infer<typeof rescheduleAppointmentSchema>;
export type CancelAppointmentBody = z.infer<typeof cancelAppointmentSchema>;
export type ListAppointmentsQuery = z.infer<typeof listAppointmentsQuerySchema>;
