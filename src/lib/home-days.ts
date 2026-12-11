import { shiftCalendarDay, zonedDayRange, zonedParts } from './timezone';

// Home's view of the calendar day. The saved profile zone decides what "today"
// means, so two devices on one account see the same meals (decision ×8).

const DAY_MS = 86_400_000;

/** Today's date in the profile zone, not the device's. */
export function profileToday(timeZone: string, now: Date = new Date()): string {
  return zonedParts(now, timeZone).date;
}

/**
 * The next instant at which the profile zone starts a new day, or null when the
 * next boundary is further away than a day (a skipped date, which a real zone
 * does not produce but a corrupt one could). Home re-reads the day at this point
 * instead of trusting a clock that was right when the screen mounted.
 */
export function nextProfileMidnight(timeZone: string, now: Date = new Date()): Date | null {
  let day = profileToday(timeZone, now);
  for (let step = 1; step <= 2; step += 1) {
    const candidate = shiftCalendarDay(day, step);
    const { start } = zonedDayRange(candidate, timeZone);
    if (start.getTime() > now.getTime()) return start;
  }
  return null;
}

/**
 * A local day label: `Today`, `Yesterday`, or a short date. The comparison is
 * against the profile's today, so a phone in another zone still says Today.
 */
export function dayLabel(day: string, today: string): string {
  if (day === today) return 'Today';
  if (day === shiftCalendarDay(today, -1)) return 'Yesterday';
  const [, month, date] = day.split('-');
  return `${MONTHS[Number(month) - 1]} ${Number(date)}`;
}

const MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

/** The whole days between two dates, for "2 days ago" style labels. */
export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00.000Z`) - Date.parse(`${from}T00:00:00.000Z`)) / DAY_MS);
}
/** One day's completed intake. An analyzing or failed meal has no macros yet. */
export type DayTotals = { calories: number; protein: number; carbs: number; fat: number };

export type CompletedMeal = {
  status: 'analyzing' | 'completed' | 'analysis_failed';
  calories: number | null;
  proteinG: number | null;
  carbsG: number | null;
  fatG: number | null;
};

/**
 * Sums only completed meals. A pending row has no macros yet and a failed row
 * never will, so counting either would misreport the day without ever showing it.
 */
export function sumCompleted(meals: readonly CompletedMeal[]): DayTotals {
  return meals.reduce<DayTotals>(
    (sum, meal) => meal.status !== 'completed' ? sum : {
      calories: sum.calories + (meal.calories ?? 0),
      protein: sum.protein + (meal.proteinG ?? 0),
      carbs: sum.carbs + (meal.carbsG ?? 0),
      fat: sum.fat + (meal.fatG ?? 0),
    },
    { calories: 0, protein: 0, carbs: 0, fat: 0 },
  );
}
