// IANA zone validation and wall-clock math shared by the profile API and the
// trigger workers. Zone arithmetic goes through Intl, so no timezone data is
// bundled into the app or the worker.

const calendarFormats = new Map<string, Intl.DateTimeFormat>();

export const DEFAULT_TIMEZONE = 'UTC';

/** True when the runtime has IANA rules for this zone. */
export function isValidTimezone(value: unknown): value is string {
  if (typeof value !== 'string' || value.length === 0 || value.length > 64) return false;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

/** The saved zone, or UTC for an existing profile whose zone is missing or invalid. */
export function effectiveTimezone(value: unknown): string {
  return isValidTimezone(value) ? value : DEFAULT_TIMEZONE;
}

/**
 * Wall-clock date (`YYYY-MM-DD`), time (`HH:mm`) and weekday (`1` = Monday …
 * `7` = Sunday) at an instant in a zone. Uses formatToParts, because timeZoneName
 * renders differently across engines and locales.
 */
export function zonedParts(instant: Date, timeZone: string) {
  let format = calendarFormats.get(timeZone);
  if (!format) {
    format = new Intl.DateTimeFormat('en-US', {
      timeZone,
      weekday: 'short',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    });
    calendarFormats.set(timeZone, format);
  }

  const parts: Record<string, string> = {};
  for (const part of format.formatToParts(instant)) parts[part.type] = part.value;

  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    time: `${parts.hour}:${parts.minute}`,
    weekday: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(parts.weekday) + 1,
  };
}

/**
 * UTC offset of a zone at an instant, in milliseconds. Seconds are truncated
 * first so the offset of a 23- or 25-hour day is a whole number of minutes.
 */
export function zonedOffset(instant: Date, timeZone: string): number {
  const whole = new Date(Math.floor(instant.getTime() / 1000) * 1000);
  const { date, time } = zonedParts(whole, timeZone);
  return Date.parse(`${date}T${time}:00.000Z`) - whole.getTime();
}

/** Calendar day offsets (`YYYY-MM-DD`) from a day, in the same zone's calendar. */
export function shiftCalendarDay(day: string, days: number): string {
  const instant = new Date(`${day}T12:00:00.000Z`);
  instant.setUTCDate(instant.getUTCDate() + days);
  return instant.toISOString().slice(0, 10);
}

/**
 * The Home calendar strip: `length` consecutive days ending today, starting on a
 * Monday. Whatever the weekday, the visible window holds the last three whole
 * weeks, so a Saturday still shows today rather than a page of the past.
 */
export function weekSnappedStrip(today: string, length = 21): string[] {
  const weekday = zonedParts(new Date(`${today}T12:00:00.000Z`), 'UTC').weekday;
  const start = shiftCalendarDay(today, -(length - 1) - (weekday - 1));
  return Array.from({ length }, (_, index) => shiftCalendarDay(start, index));
}

/** True for a selectable day: a real date that is not in the future. */
export function isSelectableDay(day: string, today: string): boolean {
  return isCalendarDay(day) && day <= today;
}

function wallClock(day: string, time: string) {
  return Date.parse(`${day}T${time}:00.000Z`);
}

/**
 * The UTC instant of a wall-clock time in a zone. Picks the earlier instant when
 * autumn's repeated hour makes the wall clock ambiguous.
 */
export function zonedInstant(day: string, time: string, timeZone: string): Date {
  const wall = wallClock(day, time);
  const candidates = [zonedOffset(new Date(wall), timeZone), zonedOffset(new Date(wall - 3_600_000), timeZone)]
    .map((offset) => wall - offset)
    .sort((a, b) => a - b);
  return new Date(candidates[0]);
}

/**
 * Start of a calendar day in a zone, as a UTC instant. Midnight is normalised
 * forward through the offset at the resolved instant, so a zone whose day does
 * not begin at midnight still yields the first instant of that date.
 */
export function zonedDayStart(day: string, timeZone: string): Date {
  let start = zonedInstant(day, '00:00', timeZone);
  for (let pass = 0; pass < 2; pass += 1) {
    const { date } = zonedParts(new Date(start.getTime() + zonedOffset(start, timeZone)), timeZone);
    if (date === day) break;
    start = zonedInstant(date, '00:00', timeZone);
  }
  return start;
}

/** The half-open `[start, end)` instant range of one calendar day in a zone. */
export function zonedDayRange(day: string, timeZone: string) {
  return { start: zonedDayStart(day, timeZone), end: zonedDayStart(shiftCalendarDay(day, 1), timeZone) };
}

/** Accepts a calendar date that exists; the API narrows it further to selectable days. */
export function isCalendarDay(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const instant = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(instant.getTime()) && instant.toISOString().slice(0, 10) === value;
}