import { z } from 'zod';

const timeString = z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/);

export const createStaffSchema = z.object({
  displayName: z.string().min(1).max(150),
  email: z.string().email().max(255).optional(),
  phone: z.string().max(32).optional(),
  designation: z.string().max(100).optional(),
  avatarUrl: z.string().url().max(512).optional(),
  bio: z.string().max(2000).optional(),
  isBookable: z.boolean().optional(),
});

export const updateStaffSchema = createStaffSchema.partial().extend({
  status: z.enum(['active', 'inactive']).optional(),
});

export const workingHourSchema = z.object({
  weekday: z.number().int().min(0).max(6),
  startLocalTime: timeString,
  endLocalTime: timeString,
  effectiveFrom: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  effectiveUntil: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});

export const setWorkingHoursSchema = z.object({
  workingHours: z.array(workingHourSchema),
});

export const breakSchema = z.object({
  weekday: z.number().int().min(0).max(6),
  startLocalTime: timeString,
  endLocalTime: timeString,
});

export const setBreaksSchema = z.object({
  breaks: z.array(breakSchema),
});

export const createTimeOffSchema = z.object({
  startsAt: z.string().datetime(),
  endsAt: z.string().datetime(),
  reason: z.string().max(500).optional(),
});

export type CreateStaffBody = z.infer<typeof createStaffSchema>;
export type UpdateStaffBody = z.infer<typeof updateStaffSchema>;
export type SetWorkingHoursBody = z.infer<typeof setWorkingHoursSchema>;
export type SetBreaksBody = z.infer<typeof setBreaksSchema>;
export type CreateTimeOffBody = z.infer<typeof createTimeOffSchema>;
