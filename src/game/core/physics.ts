import type { Rect } from "./types";

export const EPS = 1e-6;

export const overlaps = (a: Rect, b: Rect) =>
  a.x < b.x + b.w - EPS && a.x + a.w > b.x + EPS && a.y < b.y + b.h - EPS && a.y + a.h > b.y + EPS;

/** Moves `body` along one axis and stops it at the first obstacle; returns the distance really travelled. */
export function sweep(body: Rect, axis: "x" | "y", distance: number, obstacles: readonly Rect[]): number {
  const size = axis === "x" ? "w" : "h";
  const other = axis === "x" ? "y" : "x";
  const otherSize = axis === "x" ? "h" : "w";
  let left = distance;
  for (const o of obstacles) {
    const beside =
      body[other] < o[other] + o[otherSize] - EPS && body[other] + body[otherSize] > o[other] + EPS;
    if (!beside) continue;
    if (distance > 0) {
      const gap = o[axis] - (body[axis] + body[size]);
      if (gap >= -EPS && gap < left) left = Math.max(0, gap);
    } else if (distance < 0) {
      const gap = o[axis] + o[size] - body[axis];
      if (gap <= EPS && gap > left) left = Math.min(0, gap);
    }
  }
  return left;
}
