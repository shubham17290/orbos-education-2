/**
 * Time-zone-safe calendar arithmetic.
 *
 * Calendar dates are `YYYY-MM-DD` strings and times are `HH:mm` strings in
 * the viewer's local wall-clock time. All arithmetic goes through UTC
 * midnight so daylight-saving transitions and the viewer's offset can never
 * shift a date. Only `localToday()` reads the device clock.
 */

const DAY_MS = 86_400_000;
const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

const pad = (value: number) => String(value).padStart(2, '0');

/** True for a real calendar date such as `2028-02-29` (rejects `2027-02-29`). */
export function isValidDate(value: string): boolean {
  const match = DATE_RE.exec(value);
  if (!match) return false;
  const [, y, m, d] = match.map(Number) as [number, number, number, number];
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

export function isValidTime(value: string): boolean {
  return TIME_RE.test(value);
}

function toUtc(date: string): Date {
  const [y, m, d] = date.split('-').map(Number) as [number, number, number];
  return new Date(Date.UTC(y, m - 1, d));
}

function fromUtc(date: Date): string {
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
}

/** Today's date in the viewer's local time zone. */
export function localToday(now: Date = new Date()): string {
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function addDays(date: string, days: number): string {
  const value = toUtc(date);
  value.setUTCDate(value.getUTCDate() + days);
  return fromUtc(value);
}

export function addMonths(date: string, months: number): string {
  const value = toUtc(date);
  const day = value.getUTCDate();
  value.setUTCDate(1);
  value.setUTCMonth(value.getUTCMonth() + months);
  const lastDay = new Date(
    Date.UTC(value.getUTCFullYear(), value.getUTCMonth() + 1, 0),
  ).getUTCDate();
  value.setUTCDate(Math.min(day, lastDay));
  return fromUtc(value);
}

/** Whole days from `from` to `to` (negative when `to` is earlier). */
export function daysBetween(from: string, to: string): number {
  return Math.round((toUtc(to).getTime() - toUtc(from).getTime()) / DAY_MS);
}

/** 0 = Monday … 6 = Sunday (ISO weekday order used throughout the planner). */
export function weekdayIndex(date: string): number {
  return (toUtc(date).getUTCDay() + 6) % 7;
}

/** Monday of the week containing `date`. */
export function startOfWeek(date: string): string {
  return addDays(date, -weekdayIndex(date));
}

export function weekDates(date: string): string[] {
  const monday = startOfWeek(date);
  return Array.from({ length: 7 }, (_, index) => addDays(monday, index));
}

export function startOfMonth(date: string): string {
  return `${date.slice(0, 7)}-01`;
}

export function isSameMonth(a: string, b: string): boolean {
  return a.slice(0, 7) === b.slice(0, 7);
}

/** 6 × 7 Monday-first grid covering the month of `date`. */
export function monthGrid(date: string): string[][] {
  const first = startOfWeek(startOfMonth(date));
  return Array.from({ length: 6 }, (_, week) =>
    Array.from({ length: 7 }, (_, day) => addDays(first, week * 7 + day)),
  );
}

export function isWithin(date: string, start: string, end: string): boolean {
  return date >= start && date <= end;
}

// ------------------------------------------------------------------ times

export function timeToMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number) as [number, number];
  return h * 60 + m;
}

export function minutesToTime(minutes: number): string {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, Math.round(minutes)));
  return `${pad(Math.floor(clamped / 60))}:${pad(clamped % 60)}`;
}

/** Minutes from `start` to `end` on the same day (≤ 0 means invalid). */
export function minutesBetween(start: string, end: string): number {
  return timeToMinutes(end) - timeToMinutes(start);
}

// ------------------------------------------------------------- formatting

/** `09:30` → `9:30 AM`. */
export function formatTime(time: string | null): string {
  if (!time) return '';
  const minutes = timeToMinutes(time);
  const hours = Math.floor(minutes / 60);
  const suffix = hours < 12 ? 'AM' : 'PM';
  const display = hours % 12 === 0 ? 12 : hours % 12;
  return `${display}:${pad(minutes % 60)} ${suffix}`;
}

export function formatTimeRange(start: string | null, end: string | null): string {
  if (!start) return 'All day';
  return end ? `${formatTime(start)} – ${formatTime(end)}` : formatTime(start);
}

/** Minutes → `1 h 30 min`, `45 min`, `0 min`. */
export function formatMinutes(minutes: number): string {
  const total = Math.max(0, Math.round(minutes));
  const hours = Math.floor(total / 60);
  const rest = total % 60;
  if (hours === 0) return `${rest} min`;
  return rest === 0 ? `${hours} h` : `${hours} h ${rest} min`;
}

/** Minutes → `2.5` (hours, one decimal, trailing `.0` removed). */
export function toHours(minutes: number): string {
  const value = Math.round((minutes / 60) * 10) / 10;
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

export function monthName(date: string): string {
  return MONTHS[toUtc(date).getUTCMonth()]!;
}

export function weekdayName(date: string, short = false): string {
  const name = WEEKDAYS[toUtc(date).getUTCDay()]!;
  return short ? name.slice(0, 3) : name;
}

/** `Dec 4, 2026` */
export function formatDate(
  date: string,
  options: { weekday?: boolean; year?: boolean } = {},
): string {
  const value = toUtc(date);
  const base = `${MONTHS[value.getUTCMonth()]!.slice(0, 3)} ${value.getUTCDate()}`;
  const withYear = options.year === false ? base : `${base}, ${value.getUTCFullYear()}`;
  return options.weekday ? `${weekdayName(date, true)}, ${withYear}` : withYear;
}

/** `Friday, December 4, 2026` */
export function formatLongDate(date: string): string {
  const value = toUtc(date);
  return `${weekdayName(date)}, ${monthName(date)} ${value.getUTCDate()}, ${value.getUTCFullYear()}`;
}

export function formatMonthYear(date: string): string {
  return `${monthName(date)} ${date.slice(0, 4)}`;
}

/** `Nov 30 – Dec 6, 2026` */
export function formatWeekRange(date: string): string {
  const days = weekDates(date);
  const first = days[0]!;
  const last = days[6]!;
  const sameYear = first.slice(0, 4) === last.slice(0, 4);
  return `${formatDate(first, { year: !sameYear ? undefined : false })} – ${formatDate(last)}`;
}

/** Relative wording for a date compared with `today`. */
export function relativeDay(date: string, today: string): string {
  const diff = daysBetween(today, date);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Tomorrow';
  if (diff === -1) return 'Yesterday';
  if (diff > 1) return `In ${diff} days`;
  return `${-diff} days ago`;
}
