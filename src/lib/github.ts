import { isoDay } from "./github-calendar";

/** Shape of src/data/github-contributions.json (generated at build time). */
export type Contributions = {
  total: number;
  /** ISO 8601 timestamp of when the data was fetched. */
  fetchedAt: string;
  /** GitHub's date (YYYY-MM-DD) of the last day in the calendar; absent in older snapshots. */
  lastDate?: string | null;
  /**
   * 53 weeks x 7 days (Sunday first), each a level from 0 (none) to 4 (most), or null for a day
   * outside the calendar (after today in the current week, or before its first day).
   */
  weeks: (number | null)[][];
  /** Same shape as weeks, with the number of contributions; absent in older snapshots. */
  counts?: (number | null)[][];
};

/** Clamps any value to a valid level (0–4), so a bad entry never breaks the grid colors. */
export function contributionLevel(value: number): 0 | 1 | 2 | 3 | 4 {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(4, Math.round(value))) as 0 | 1 | 2 | 3 | 4;
}

/**
 * Day number (days since the epoch) of the snapshot's last calendar day: GitHub's own date when
 * present, else the UTC date of fetchedAt. Deterministic, so server and client render the same.
 */
export function snapshotLastDay(data: Pick<Contributions, "lastDate" | "fetchedAt">): number {
  return isoDay(data.lastDate) ?? Math.floor(Date.parse(data.fetchedAt) / 86_400_000);
}
