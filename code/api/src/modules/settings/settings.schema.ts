import { z } from 'zod';

export const bookingPrefsSchema = z.object({
  bookingLeadTimeMinutes: z.number().int().min(0).max(10080).optional(),
  bookingMaxAdvanceDays: z.number().int().min(1).max(365).optional(),
  cancellationWindowHours: z.number().int().min(0).max(720).optional(),
  allowOnlineBooking: z.boolean().optional(),
  allowOnlineRescheduling: z.boolean().optional(),
  allowOnlineCancellation: z.boolean().optional(),
  slotStartTime: z.string().regex(/^\d{2}:\d{2}$/).optional(), // "HH:MM"
  slotEndTime: z.string().regex(/^\d{2}:\d{2}$/).optional(),   // "HH:MM"
});

export const notificationPrefsSchema = z.object({
  newBookingAlerts: z.boolean().optional(),
  appointmentReminders: z.boolean().optional(),
  paymentUpdates: z.boolean().optional(),
  weeklySummary: z.boolean().optional(),
  reminderHoursBefore: z.array(z.number().int().min(0)).optional(),
});

export const paymentSettingsSchema = z.object({
  currency: z.string().max(8).optional(),
  taxEnabled: z.boolean().optional(),
  taxPercentage: z.number().int().min(0).max(100).optional(),
  acceptOnlinePayments: z.boolean().optional(),
  sendPaymentReceipts: z.boolean().optional(),
  paymentTerms: z.string().max(2000).optional(),
  cancellationPolicy: z.string().max(2000).optional(),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8).max(128),
});

export type BookingPrefsBody = z.infer<typeof bookingPrefsSchema>;
export type NotificationPrefsBody = z.infer<typeof notificationPrefsSchema>;
export type PaymentSettingsBody = z.infer<typeof paymentSettingsSchema>;
export type ChangePasswordBody = z.infer<typeof changePasswordSchema>;
