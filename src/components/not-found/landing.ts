/**
 * Where on the floor the fallen 4 comes to rest: in the open, never drawn over his bowl, the bag, Bobby,
 * his rug or the home button. As close as it can to where it would fall by itself, and as big: a spot a
 * little further back, where it is drawn a little smaller, wins over one far to the side. Pure numbers (px).
 */

export type Box = { left: number; right: number; top: number; bottom: number };
type Point = { x: number; y: number };

/** The smallest the 4 is drawn, as a share of its size on the sign. */
export const MIN_SCALE = 0.4;
/** Air (px) kept around it. */
const AIR = 6;
const STEPS = 48;
/** How far (px) it would rather go than be drawn at no size at all: a tenth smaller costs a tenth of this. */
const SHRINK_COST = 1200;

const shared = (a: Box, b: Box) =>
  Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));

/** `size`: the turned 4's box at full size; `wish`: its middle if nothing were in the way. */
export function findLanding({ size, floor, avoid, wish }: { size: { w: number; h: number }; floor: Box; avoid: Box[]; wish: Point }): Point & { scale: number } {
  let best: (Point & { scale: number; cost: number }) | null = null;
  let least = { x: wish.x, y: wish.y, scale: 1, over: Infinity };
  for (let step = 10; step >= MIN_SCALE * 10; step--) {
    const scale = step / 10;
    const hw = (size.w * scale) / 2 + AIR;
    const hh = (size.h * scale) / 2 + AIR;
    const x0 = floor.left + hw;
    const x1 = floor.right - hw;
    const y0 = floor.top + hh;
    const y1 = floor.bottom - hh;
    if (x1 < x0 || y1 < y0) continue;
    const at = (x: number, y: number) => {
      const box = { left: x - hw, right: x + hw, top: y - hh, bottom: y + hh };
      const over = avoid.reduce((n, a) => n + shared(box, a), 0);
      const cost = Math.hypot(x - wish.x, y - wish.y) + (1 - scale) * SHRINK_COST;
      if (over === 0 && (!best || cost < best.cost)) best = { x, y, scale, cost };
      if (over < least.over) least = { x, y, scale, over };
    };
    // the wished spot itself (kept on the floor), then a grid over the whole floor
    at(Math.min(x1, Math.max(x0, wish.x)), Math.min(y1, Math.max(y0, wish.y)));
    for (let i = 0; i <= STEPS; i++) for (let j = 0; j <= STEPS; j++) at(x0 + ((x1 - x0) * i) / STEPS, y0 + ((y1 - y0) * j) / STEPS);
  }
  // no free spot at any size: where it covers the least
  const { x, y, scale } = (best as typeof least | null) ?? least;
  return { x, y, scale };
}
