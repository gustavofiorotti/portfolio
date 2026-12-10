import { describe, expect, it } from "vitest";
import type { DayCell } from "@/lib/github-calendar";
import { lastDrawn, moveCursor } from "./grid-nav";

// 3 weeks; the first starts on Tuesday (calendar start), the last ends on Wednesday (today)
const L = [
  [null, null, 1, 1, 1, 1, 1],
  [0, 0, 0, 0, 0, 0, 0],
  [2, 2, 2, 2, null, null, null],
];
const grid: DayCell[][] = L.map((w) => w.map((level, d) => ({ day: d, level, count: null })));

describe("grid keyboard cursor", () => {
  it("starts on today", () => {
    expect(lastDrawn(grid)).toEqual({ c: 2, d: 3 });
  });

  it("arrows move by week and weekday and stop at the edges", () => {
    expect(moveCursor(grid, { c: 1, d: 0 }, "ArrowRight")).toEqual({ c: 2, d: 0 });
    expect(moveCursor(grid, { c: 2, d: 0 }, "ArrowRight")).toBeNull();
    expect(moveCursor(grid, { c: 1, d: 3 }, "ArrowDown")).toEqual({ c: 1, d: 4 });
    expect(moveCursor(grid, { c: 1, d: 6 }, "ArrowDown")).toBeNull();
    expect(moveCursor(grid, { c: 1, d: 0 }, "ArrowLeft")).toBeNull(); // Sunday of week 0 is not drawn
    expect(moveCursor(grid, { c: 1, d: 5 }, "ArrowRight")).toBeNull(); // future days are not drawn
  });

  it("Home/End go to the ends of the row, with Ctrl to the first and last day", () => {
    expect(moveCursor(grid, { c: 1, d: 2 }, "Home")).toEqual({ c: 0, d: 2 });
    expect(moveCursor(grid, { c: 0, d: 1 }, "End")).toEqual({ c: 2, d: 1 });
    expect(moveCursor(grid, { c: 1, d: 6 }, "End")).toEqual({ c: 1, d: 6 });
    expect(moveCursor(grid, { c: 1, d: 1 }, "Home", true)).toEqual({ c: 0, d: 2 });
    expect(moveCursor(grid, { c: 0, d: 2 }, "End", true)).toEqual({ c: 2, d: 3 });
    expect(moveCursor(grid, { c: 0, d: 2 }, "a")).toBeNull();
  });
});
