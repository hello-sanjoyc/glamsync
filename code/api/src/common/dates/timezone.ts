import { fromZonedTime, toZonedTime, format } from 'date-fns-tz';

/**
 * Converts a date-only string (YYYY-MM-DD) plus a local time (HH:mm) in a given
 * IANA timezone into a UTC Date. Never use native Date string parsing for
 * date-only booking inputs, since that assumes the runtime's local timezone.
 */
export function zonedDateTimeToUtc(dateOnly: string, time: string, timezone: string): Date {
  const isoLocal = `${dateOnly}T${time}:00`;
  return fromZonedTime(isoLocal, timezone);
}

export function utcToZoned(date: Date, timezone: string): Date {
  return toZonedTime(date, timezone);
}

export function formatInTimezone(date: Date, timezone: string, pattern = 'yyyy-MM-dd HH:mm:ssXXX'): string {
  return format(date, pattern, { timeZone: timezone });
}

export function isValidIanaTimezone(timezone: string): boolean {
  try {
    Intl.DateTimeFormat(undefined, { timeZone: timezone });
    return true;
  } catch {
    return false;
  }
}

export function getWeekdayInTimezone(date: Date, timezone: string): number {
  const zoned = toZonedTime(date, timezone);
  return zoned.getDay();
}
