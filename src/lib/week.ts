/**
 * ISO-8601 weeks in UTC — the identity of a weekly contract.
 *
 * Weeks start Monday and belong to the year that owns their Thursday, which is
 * what makes "2026-W01" start on 2025-12-29. All math is done on UTC calendar
 * days, so a visitor's local timezone cannot split or duplicate a week.
 */

const DAY_MS = 86_400_000;

/** UTC calendar day key, "YYYY-MM-DD" (mirrors lib/daily, kept local to avoid a cycle). */
function dateKeyFromMs(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

function utcMidnight(d: Date): number {
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
}

/** Monday-based day index: Mon = 0 … Sun = 6. */
function mondayIndex(d: Date): number {
  return (d.getUTCDay() + 6) % 7;
}

/** ISO week key, "YYYY-Www" (e.g. 2026-W47). */
export function utcWeekKey(d: Date = new Date()): string {
  // Move to the Thursday of this ISO week — its year is the week's year.
  const thursday = new Date(utcMidnight(d) - mondayIndex(d) * DAY_MS + 3 * DAY_MS);
  const year = thursday.getUTCFullYear();
  // The Thursday of week 1 is the Thursday of the week containing Jan 4.
  const jan4 = new Date(Date.UTC(year, 0, 4));
  const week1Thursday = utcMidnight(jan4) - mondayIndex(jan4) * DAY_MS + 3 * DAY_MS;
  const week = 1 + Math.round((utcMidnight(thursday) - week1Thursday) / (7 * DAY_MS));
  return `${year}-W${String(week).padStart(2, "0")}`;
}

/** The Monday of an ISO week, as a UTC timestamp. */
function weekStartMs(weekKey: string): number {
  const [yearPart, weekPart] = weekKey.split("-W");
  const year = Number(yearPart);
  const week = Number(weekPart);
  if (!Number.isFinite(year) || !Number.isFinite(week) || week < 1 || week > 53) {
    return utcMidnight(new Date());
  }
  const jan4 = new Date(Date.UTC(year, 0, 4));
  const week1Monday = utcMidnight(jan4) - mondayIndex(jan4) * DAY_MS;
  return week1Monday + (week - 1) * 7 * DAY_MS;
}

/** The seven UTC date keys of an ISO week, Monday first. */
export function weekDates(weekKey: string): string[] {
  const start = weekStartMs(weekKey);
  return Array.from({ length: 7 }, (_, i) => dateKeyFromMs(start + i * DAY_MS));
}

/** Monday-first day letters for the contract strip. */
export const WEEKDAY_GLYPHS = ["M", "T", "W", "T", "F", "S", "S"] as const;
