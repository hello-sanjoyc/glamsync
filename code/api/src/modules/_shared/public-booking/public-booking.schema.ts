import { z } from 'zod';

export const publicAvailabilityQuerySchema = z.object({
  staffId: z.string().uuid(),
  serviceId: z.string().uuid().optional(),
  packageId: z.string().uuid().optional(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export const publicCreateAppointmentSchema = z.object({
  client: z.object({
    fullName: z.string().min(1).max(150),
    email: z.string().email().max(255).optional(),
    phone: z.string().min(6).max(32),
  }),
  startAt: z.string().datetime(),
  staffId: z.string().uuid(),
  serviceId: z.string().uuid().optional(),
  packageId: z.string().uuid().optional(),
  customerNotes: z.string().max(1000).optional(),
}).refine((v) => Boolean(v.serviceId) !== Boolean(v.packageId), {
  message: 'Exactly one of serviceId or packageId must be provided',
});

export const publicManageBookingSchema = z.object({
  token: z.string().min(1),
});

export const publicRescheduleBookingSchema = z.object({
  token: z.string().min(1),
  startAt: z.string().datetime(),
});

export type PublicAvailabilityQuery = z.infer<typeof publicAvailabilityQuerySchema>;
export type PublicCreateAppointmentBody = z.infer<typeof publicCreateAppointmentSchema>;
export type PublicManageBookingBody = z.infer<typeof publicManageBookingSchema>;
export type PublicRescheduleBookingBody = z.infer<typeof publicRescheduleBookingSchema>;
