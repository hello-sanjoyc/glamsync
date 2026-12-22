import { zonedDateTimeToUtc } from '../../common/dates/timezone.js';
import type { TimeSlot } from './availability.types.js';

/**
 * Removes the portion of `busy` that overlaps each slot in `free`,
 * splitting a slot into up to two pieces when the busy interval falls
 * strictly inside it. Pure function, no I/O — kept separate from
 * AvailabilityService so it can be unit tested directly.
 */
export function subtractInterval(free: TimeSlot[], busy: TimeSlot): TimeSlot[] {
  const result: TimeSlot[] = [];
  for (const slot of free) {
    if (busy.endAt <= slot.startAt || busy.startAt >= slot.endAt) {
      result.push(slot);
      continue;
    }
    if (busy.startAt > slot.startAt) {
      result.push({
        startAt: slot.startAt,
        endAt: new Date(Math.min(busy.startAt.getTime(), slot.endAt.getTime())),
      });
    }
    if (busy.endAt < slot.endAt) {
      result.push({
        startAt: new Date(Math.max(busy.endAt.getTime(), slot.startAt.getTime())),
        endAt: slot.endAt,
      });
    }
  }
  return result.filter((s) => s.endAt > s.startAt);
}

const WEEKDAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/**
 * Returns the 0 (Sunday) - 6 (Saturday) weekday that the given date-only
 * string represents in the given IANA timezone. Uses local noon (rather
 * than midnight) as the reference instant purely to stay clear of any
 * DST-transition edge case at midnight; the weekday is read back out via
 * Intl in the same timezone, so the conversion is self-consistent.
 */
export function resolveWeekdayInTimezone(dateOnly: string, timezone: string): number {
  const localNoon = zonedDateTimeToUtc(dateOnly, '12:00', timezone);
  const weekdayName = new Intl.DateTimeFormat('en-US', { timeZone: timezone, weekday: 'short' }).format(
    localNoon,
  );
  const weekdayIndex = WEEKDAY_NAMES.indexOf(weekdayName);
  if (weekdayIndex === -1) {
    throw new Error(`Unable to resolve weekday for ${dateOnly} in timezone ${timezone}`);
  }
  return weekdayIndex;
}

export function isEffectiveOnDate(
  wh: { effectiveFrom: string | null; effectiveUntil: string | null },
  dateOnly: string,
): boolean {
  if (wh.effectiveFrom && dateOnly < wh.effectiveFrom) return false;
  if (wh.effectiveUntil && dateOnly > wh.effectiveUntil) return false;
  return true;
}
