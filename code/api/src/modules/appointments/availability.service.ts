import { and, eq, gte, isNull, lte } from 'drizzle-orm';
import { db } from '../../db/client.js';
import { staffWorkingHours, staffBreaks, staffTimeOff } from '../../db/schema/staff.js';
import { appointmentStaffAssignments } from '../../db/schema/appointments.js';
import { blockedSlots } from '../../db/schema/availability.js';
import { zonedDateTimeToUtc } from '../../common/dates/timezone.js';
import { subtractInterval, resolveWeekdayInTimezone, isEffectiveOnDate } from './slot-math.js';
import type { SlotQuery, TimeSlot } from './availability.types.js';

const DEFAULT_SLOT_GRANULARITY_MINUTES = 15;

/**
 * Computes bookable start times for a single staff member on a single
 * (business-timezone) calendar date, accounting for working hours, breaks,
 * time off, existing non-cancelled bookings, and the service's buffer
 * requirements. This is a read-time computation for UI display only — the
 * authoritative double-booking guarantee is the database exclusion
 * constraint enforced at write time in the appointments module.
 */
export class AvailabilityService {
  async getAvailableSlots(query: SlotQuery): Promise<TimeSlot[]> {
    const weekday = resolveWeekdayInTimezone(query.date, query.timezone);
    const totalDurationMinutes = query.bufferBeforeMinutes + query.durationMinutes + query.bufferAfterMinutes;

    const workingHours = await db
      .select()
      .from(staffWorkingHours)
      .where(and(eq(staffWorkingHours.staffId, query.staffId), eq(staffWorkingHours.weekday, weekday)));

    const applicableWindows = workingHours.filter((wh) => isEffectiveOnDate(wh, query.date));
    if (applicableWindows.length === 0) return [];

    let freeWindows: TimeSlot[] = applicableWindows.map((wh) => ({
      startAt: zonedDateTimeToUtc(query.date, wh.startLocalTime.slice(0, 5), query.timezone),
      endAt: zonedDateTimeToUtc(query.date, wh.endLocalTime.slice(0, 5), query.timezone),
    }));

    const breaks = await db
      .select()
      .from(staffBreaks)
      .where(and(eq(staffBreaks.staffId, query.staffId), eq(staffBreaks.weekday, weekday)));

    for (const brk of breaks) {
      const breakSlot: TimeSlot = {
        startAt: zonedDateTimeToUtc(query.date, brk.startLocalTime.slice(0, 5), query.timezone),
        endAt: zonedDateTimeToUtc(query.date, brk.endLocalTime.slice(0, 5), query.timezone),
      };
      freeWindows = subtractInterval(freeWindows, breakSlot);
    }

    const dayStart = zonedDateTimeToUtc(query.date, '00:00', query.timezone);
    const dayEnd = zonedDateTimeToUtc(query.date, '23:59', query.timezone);

    const timeOffRows = await db
      .select()
      .from(staffTimeOff)
      .where(
        and(
          eq(staffTimeOff.staffId, query.staffId),
          eq(staffTimeOff.status, 'approved'),
          lte(staffTimeOff.startsAt, dayEnd),
          gte(staffTimeOff.endsAt, dayStart),
        ),
      );
    for (const timeOff of timeOffRows) {
      freeWindows = subtractInterval(freeWindows, { startAt: timeOff.startsAt, endAt: timeOff.endsAt });
    }

    const blocked = await db
      .select()
      .from(blockedSlots)
      .where(
        and(
          eq(blockedSlots.staffId, query.staffId),
          lte(blockedSlots.startsAt, dayEnd),
          gte(blockedSlots.endsAt, dayStart),
        ),
      );
    for (const block of blocked) {
      freeWindows = subtractInterval(freeWindows, { startAt: block.startsAt, endAt: block.endsAt });
    }

    const existingAssignments = await db
      .select()
      .from(appointmentStaffAssignments)
      .where(
        and(
          eq(appointmentStaffAssignments.staffId, query.staffId),
          isNull(appointmentStaffAssignments.cancelledAt),
          lte(appointmentStaffAssignments.startAt, dayEnd),
          gte(appointmentStaffAssignments.endAt, dayStart),
        ),
      );
    for (const assignment of existingAssignments) {
      freeWindows = subtractInterval(freeWindows, { startAt: assignment.startAt, endAt: assignment.endAt });
    }

    const granularityMs = (query.slotGranularityMinutes ?? DEFAULT_SLOT_GRANULARITY_MINUTES) * 60_000;
    const totalDurationMs = totalDurationMinutes * 60_000;
    const serviceDurationMs = query.durationMinutes * 60_000;
    const bufferBeforeMs = query.bufferBeforeMinutes * 60_000;

    const slots: TimeSlot[] = [];
    for (const window of freeWindows) {
      let cursor = window.startAt.getTime();
      const windowEnd = window.endAt.getTime();
      while (cursor + totalDurationMs <= windowEnd) {
        const serviceStart = cursor + bufferBeforeMs;
        slots.push({
          startAt: new Date(serviceStart),
          endAt: new Date(serviceStart + serviceDurationMs),
        });
        cursor += granularityMs;
      }
    }

    return slots.sort((a, b) => a.startAt.getTime() - b.startAt.getTime());
  }
}
