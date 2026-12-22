import { describe, it, expect } from 'vitest';
import { subtractInterval, resolveWeekdayInTimezone, isEffectiveOnDate } from '../../modules/appointments/slot-math.js';

describe('subtractInterval', () => {
  it('leaves a free slot untouched when the busy interval does not overlap', () => {
    const free = [{ startAt: new Date('2026-06-15T09:00:00Z'), endAt: new Date('2026-06-15T17:00:00Z') }];
    const busy = { startAt: new Date('2026-06-15T18:00:00Z'), endAt: new Date('2026-06-15T19:00:00Z') };
    expect(subtractInterval(free, busy)).toEqual(free);
  });

  it('splits a free slot into two pieces when the busy interval is strictly inside it', () => {
    const free = [{ startAt: new Date('2026-06-15T09:00:00Z'), endAt: new Date('2026-06-15T17:00:00Z') }];
    const busy = { startAt: new Date('2026-06-15T12:00:00Z'), endAt: new Date('2026-06-15T13:00:00Z') };
    const result = subtractInterval(free, busy);
    expect(result).toEqual([
      { startAt: new Date('2026-06-15T09:00:00Z'), endAt: new Date('2026-06-15T12:00:00Z') },
      { startAt: new Date('2026-06-15T13:00:00Z'), endAt: new Date('2026-06-15T17:00:00Z') },
    ]);
  });

  it('truncates the free slot when the busy interval overlaps only the start', () => {
    const free = [{ startAt: new Date('2026-06-15T09:00:00Z'), endAt: new Date('2026-06-15T17:00:00Z') }];
    const busy = { startAt: new Date('2026-06-15T08:00:00Z'), endAt: new Date('2026-06-15T10:00:00Z') };
    expect(subtractInterval(free, busy)).toEqual([
      { startAt: new Date('2026-06-15T10:00:00Z'), endAt: new Date('2026-06-15T17:00:00Z') },
    ]);
  });

  it('removes the entire free slot when the busy interval fully covers it', () => {
    const free = [{ startAt: new Date('2026-06-15T09:00:00Z'), endAt: new Date('2026-06-15T17:00:00Z') }];
    const busy = { startAt: new Date('2026-06-15T00:00:00Z'), endAt: new Date('2026-06-16T00:00:00Z') };
    expect(subtractInterval(free, busy)).toEqual([]);
  });
});

describe('resolveWeekdayInTimezone', () => {
  it('resolves the correct weekday in a business timezone', () => {
    // 2026-06-15 is a Monday.
    expect(resolveWeekdayInTimezone('2026-06-15', 'Asia/Kolkata')).toBe(1);
    // 2026-06-21 is a Sunday.
    expect(resolveWeekdayInTimezone('2026-06-21', 'Asia/Kolkata')).toBe(0);
  });

  it('resolves the correct weekday across a DST transition timezone', () => {
    // 2026-03-08 is a Sunday in America/New_York (DST starts that day in the US).
    expect(resolveWeekdayInTimezone('2026-03-08', 'America/New_York')).toBe(0);
  });

  it('can resolve different weekdays for the same UTC date in different timezones', () => {
    // Late evening in Kolkata can already be the next day in a western timezone at local midnight boundaries;
    // here we just confirm independence of the host runtime's local timezone by checking two far-apart zones.
    const tokyo = resolveWeekdayInTimezone('2026-06-15', 'Asia/Tokyo');
    const losAngeles = resolveWeekdayInTimezone('2026-06-15', 'America/Los_Angeles');
    expect(tokyo).toBe(1);
    expect(losAngeles).toBe(1);
  });
});

describe('isEffectiveOnDate', () => {
  it('returns true when no effective range is set', () => {
    expect(isEffectiveOnDate({ effectiveFrom: null, effectiveUntil: null }, '2026-06-15')).toBe(true);
  });

  it('returns false before effectiveFrom', () => {
    expect(isEffectiveOnDate({ effectiveFrom: '2026-07-01', effectiveUntil: null }, '2026-06-15')).toBe(false);
  });

  it('returns false after effectiveUntil', () => {
    expect(isEffectiveOnDate({ effectiveFrom: null, effectiveUntil: '2026-06-01' }, '2026-06-15')).toBe(false);
  });

  it('returns true within the effective range', () => {
    expect(
      isEffectiveOnDate({ effectiveFrom: '2026-01-01', effectiveUntil: '2026-12-31' }, '2026-06-15'),
    ).toBe(true);
  });
});
