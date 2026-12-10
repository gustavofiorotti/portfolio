import type { DayCell } from "@/lib/github-calendar";

export type Pos = { c: number; d: number };

const drawn = (grid: DayCell[][], c: number, d: number) => grid[c]?.[d]?.level != null;

/** The latest drawn day (today), where keyboard focus starts. */
export function lastDrawn(grid: DayCell[][]): Pos | null {
  for (let c = grid.length - 1; c >= 0; c--) for (let d = 6; d >= 0; d--) if (drawn(grid, c, d)) return { c, d };
  return null;
}

function firstDrawn(grid: DayCell[][]): Pos | null {
  for (let c = 0; c < grid.length; c++) for (let d = 0; d < 7; d++) if (drawn(grid, c, d)) return { c, d };
  return null;
}

/** First drawn cell from `from` stepping by (dc, dd), or null when the edge comes first. */
function walk(grid: DayCell[][], from: Pos, dc: number, dd: number): Pos | null {
  let { c, d } = from;
  for (;;) {
    c += dc;
    d += dd;
    if (c < 0 || c >= grid.length || d < 0 || d > 6) return null;
    if (drawn(grid, c, d)) return { c, d };
  }
}

/**
 * Where a key moves the keyboard cursor in the grid (rows are weekdays, columns are weeks), as in
 * the ARIA grid pattern: arrows step over the slots that are not drawn, Home/End go to the ends of
 * the row, Ctrl+Home/End to the first and last day. Null when the key does not move the cursor.
 */
export function moveCursor(grid: DayCell[][], from: Pos, key: string, ctrl = false): Pos | null {
  switch (key) {
    case "ArrowLeft":
      return walk(grid, from, -1, 0);
    case "ArrowRight":
      return walk(grid, from, 1, 0);
    case "ArrowUp":
      return walk(grid, from, 0, -1);
    case "ArrowDown":
      return walk(grid, from, 0, 1);
    case "Home":
      return ctrl ? firstDrawn(grid) : walk(grid, { c: -1, d: from.d }, 1, 0);
    case "End":
      return ctrl ? lastDrawn(grid) : walk(grid, { c: grid.length, d: from.d }, -1, 0);
    default:
      return null;
  }
}
