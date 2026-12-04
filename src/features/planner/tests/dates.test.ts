import { describe, expect, it } from 'vitest';
import {
  addDays,
  addMonths,
  daysBetween,
  formatDate,
  formatLongDate,
  formatMinutes,
  formatTime,
  formatWeekRange,
  isValidDate,
  isValidTime,
  localToday,
  minutesBetween,
  monthGrid,
  relativeDay,
  startOfWeek,
  toHours,
  weekDates,
  weekdayIndex,
} from '../lib/dates';

describe('date validation', () => {
  it('accepts real calendar dates only', () => {
    expect(isValidDate('2026-12-04')).toBe(true);
    expect(isValidDate('2028-02-29')).toBe(true);
    expect(isValidDate('2027-02-29')).toBe(false);
    expect(isValidDate('2026-13-01')).toBe(false);
    expect(isValidDate('2026-4-1')).toBe(false);
    expect(isValidDate('')).toBe(false);
  });

  it('accepts 24-hour HH:mm times only', () => {
    expect(isValidTime('00:00')).toBe(true);
    expect(isValidTime('23:59')).toBe(true);
    expect(isValidTime('24:00')).toBe(false);
    expect(isValidTime('9:30')).toBe(false);
    expect(isValidTime('12:60')).toBe(false);
  });
});

describe('time-zone-safe arithmetic', () => {
  it('adds days across month, year and leap boundaries', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });

  it('is unaffected by daylight-saving transitions', () => {
    // 2026-03-08 (US) and 2026-03-29 (EU) are DST change days; arithmetic is UTC-based.
    expect(addDays('2026-03-07', 1)).toBe('2026-03-08');
    expect(addDays('2026-03-08', 1)).toBe('2026-03-09');
    expect(daysBetween('2026-03-28', '2026-03-30')).toBe(2);
  });

  it('clamps month navigation to the last day of shorter months', () => {
    expect(addMonths('2026-01-31', 1)).toBe('2026-02-28');
    expect(addMonths('2026-12-15', 1)).toBe('2027-01-15');
    expect(addMonths('2026-01-10', -1)).toBe('2025-12-10');
  });

  it('builds Monday-first weeks', () => {
    expect(weekdayIndex('2026-12-07')).toBe(0); // Monday
    expect(weekdayIndex('2026-12-06')).toBe(6); // Sunday
    expect(startOfWeek('2026-12-04')).toBe('2026-11-30');
    expect(startOfWeek('2026-12-06')).toBe('2026-11-30');
    expect(weekDates('2026-12-04')).toEqual([
      '2026-11-30',
      '2026-12-01',
      '2026-12-02',
      '2026-12-03',
      '2026-12-04',
      '2026-12-05',
      '2026-12-06',
    ]);
  });

  it('builds a 6×7 month grid that contains the whole month', () => {
    const grid = monthGrid('2026-12-04');
    expect(grid).toHaveLength(6);
    expect(grid.every((week) => week.length === 7)).toBe(true);
    const flat = grid.flat();
    expect(flat[0]).toBe('2026-11-30');
    expect(flat).toContain('2026-12-01');
    expect(flat).toContain('2026-12-31');
  });

  it('reads the local calendar date from the device clock', () => {
    // Local constructor → local date regardless of the machine's offset.
    expect(localToday(new Date(2026, 11, 4, 23, 59))).toBe('2026-12-04');
    expect(localToday(new Date(2026, 11, 5, 0, 1))).toBe('2026-12-05');
  });
});

describe('durations and formatting', () => {
  it('computes same-day minutes', () => {
    expect(minutesBetween('09:00', '10:30')).toBe(90);
    expect(minutesBetween('10:00', '09:00')).toBe(-60);
  });

  it('formats times, durations and hours', () => {
    expect(formatTime('00:05')).toBe('12:05 AM');
    expect(formatTime('12:00')).toBe('12:00 PM');
    expect(formatTime('19:30')).toBe('7:30 PM');
    expect(formatMinutes(45)).toBe('45 min');
    expect(formatMinutes(120)).toBe('2 h');
    expect(formatMinutes(95)).toBe('1 h 35 min');
    expect(toHours(90)).toBe('1.5');
    expect(toHours(120)).toBe('2');
  });

  it('formats dates without shifting them', () => {
    expect(formatDate('2026-12-04')).toBe('Dec 4, 2026');
    expect(formatLongDate('2026-12-04')).toBe('Friday, December 4, 2026');
    expect(formatWeekRange('2026-12-04')).toBe('Nov 30 – Dec 6, 2026');
    expect(formatWeekRange('2026-12-30')).toBe('Dec 28, 2026 – Jan 3, 2027');
  });

  it('describes relative days', () => {
    expect(relativeDay('2026-12-04', '2026-12-04')).toBe('Today');
    expect(relativeDay('2026-12-05', '2026-12-04')).toBe('Tomorrow');
    expect(relativeDay('2026-12-03', '2026-12-04')).toBe('Yesterday');
    expect(relativeDay('2026-12-10', '2026-12-04')).toBe('In 6 days');
  });
});
