import { z } from 'zod';

const dateOnly = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

export const calendarDayQuerySchema = z.object({
  date: dateOnly,
  staffId: z.string().uuid().optional(),
});

export const calendarWeekQuerySchema = z.object({
  weekStart: dateOnly,
  staffId: z.string().uuid().optional(),
});

export const calendarMonthQuerySchema = z.object({
  month: z.string().regex(/^\d{4}-\d{2}$/),
  staffId: z.string().uuid().optional(),
});

export const createBlockedSlotSchema = z.object({
  staffId: z.string().uuid().optional(),
  startsAt: z.string().datetime(),
  endsAt: z.string().datetime(),
  reason: z.string().max(500).optional(),
});

export type CalendarDayQuery = z.infer<typeof calendarDayQuerySchema>;
export type CalendarWeekQuery = z.infer<typeof calendarWeekQuerySchema>;
export type CalendarMonthQuery = z.infer<typeof calendarMonthQuerySchema>;
export type CreateBlockedSlotBody = z.infer<typeof createBlockedSlotSchema>;
