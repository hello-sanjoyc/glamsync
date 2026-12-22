import { describe, it, expect } from 'vitest';
import { zonedDateTimeToUtc, isValidIanaTimezone } from '../../common/dates/timezone.js';

describe('timezone utilities', () => {
  it('converts a date-only + local time in a business timezone to the correct UTC instant', () => {
    const utc = zonedDateTimeToUtc('2026-06-15', '14:30', 'Asia/Kolkata');
    // IST is UTC+5:30, so 14:30 IST == 09:00 UTC
    expect(utc.toISOString()).toBe('2026-06-15T09:00:00.000Z');
  });

  it('handles timezones with daylight saving transitions', () => {
    const utc = zonedDateTimeToUtc('2026-07-01', '10:00', 'America/New_York');
    // EDT is UTC-4 in July
    expect(utc.toISOString()).toBe('2026-07-01T14:00:00.000Z');
  });

  it('validates IANA timezone identifiers', () => {
    expect(isValidIanaTimezone('Asia/Kolkata')).toBe(true);
    expect(isValidIanaTimezone('Not/AZone')).toBe(false);
  });
});
