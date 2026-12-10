/**
 * Lines the contribution grid up with the visitor's today, so the last column ends today like on
 * GitHub even when the snapshot (src/data/github-contributions.json) is a few days old: days after
 * today are not drawn (null), and days between the snapshot and today count as empty (0) with an
 * unknown count. Every cell keeps its real date as a day number (days since the epoch), anchored
 * to GitHub's own date for the last day of the snapshot, so a cell's date never depends on the
 * visitor's time zone.
 */

type Grid = (number | null)[][];

export type DayCell = {
  /** Days since the epoch (UTC calendar date); format it with timeZone "UTC". */
  day: number;
  /** Level 0–4, or null for a day outside the calendar (not drawn). */
  level: number | null;
  /** Contributions that day, or null when unknown (after the snapshot, or an old snapshot). */
  count: number | null;
};

const DAY_MS = 86_400_000;

/** Days since the epoch for the local calendar date of `date` (time of day and DST ignored). */
export function localDay(date: Date): number {
  return Math.round(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY_MS);
}

/** Days since the epoch for an ISO calendar date (YYYY-MM-DD), or null if it is not one. */
export function isoDay(iso: string | null | undefined): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso ?? "");
  return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) / DAY_MS : null;
}

/** A day number from localDay or isoDay as a Date at UTC midnight. */
export function dayToDate(day: number): Date {
  return new Date(day * DAY_MS);
}

/** Weekday (0 = Sunday) of a day number. */
function weekday(day: number): number {
  return dayToDate(day).getUTCDay();
}

/**
 * The grid (Sunday-first columns, oldest first) shifted and trimmed to end on `todayDay`.
 * `lastDay` is the snapshot's last calendar day. A visitor whose today is behind it (time zone or
 * clock) sees the snapshot as is: data that exists is never hidden.
 */
export function alignDays(weeks: Grid, counts: Grid | undefined, lastDay: number, todayDay: number): DayCell[][] {
  const n = weeks.length;
  const today = Math.max(todayDay, lastDay);
  const lastSunday = lastDay - weekday(lastDay);
  const todaySunday = today - weekday(today);
  const shift = Math.round((todaySunday - lastSunday) / 7);
  return Array.from({ length: n }, (_, c) => {
    const source = weeks[c + shift] ?? [];
    const sourceCounts = counts?.[c + shift] ?? [];
    return Array.from({ length: 7 }, (_, d): DayCell => {
      const day = todaySunday - (n - 1 - c) * 7 + d;
      if (day > today) return { day, level: null, count: null }; // the future: GitHub draws nothing there
      const level = source[d];
      if (level === undefined || level === null) return { day, level: day > lastDay ? 0 : null, count: null }; // after the snapshot: no data yet
      const count = sourceCounts[d];
      return { day, level, count: typeof count === "number" ? count : null };
    });
  });
}
