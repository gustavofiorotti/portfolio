/**
 * Where on the floor the fallen 4 comes to rest: in the open, clear of his bowl, the bag, Bobby in his
 * pouf and the home button, as close as it can to where it would fall by itself. Always as big as on the
 * sign (Gustavo, 22/12): with no free spot that size, it lies where it covers the least. Pure numbers (px).
 */

export type Box = { left: number; right: number; top: number; bottom: number };
type Point = { x: number; y: number };

/** Air (px) kept around it. */
const AIR = 6;
const STEPS = 48;

const shared = (a: Box, b: Box) =>
  Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));

/** `shape`: the turned 4 as boxes around its middle (0, 0); `wish`: its middle if nothing were in the way. */
export function findLanding({ shape, floor, avoid, wish }: { shape: Box[]; floor: Box; avoid: Box[]; wish: Point }): Point {
  const hw = Math.max(...shape.flatMap((s) => [-s.left, s.right])) + AIR;
  const hh = Math.max(...shape.flatMap((s) => [-s.top, s.bottom])) + AIR;
  const y1 = floor.bottom - hh;
  const x0 = floor.left + hw;
  const x1 = Math.max(x0, floor.right - hw);
  // a floor shorter than the 4: it lies at the bottom of the page
  const y0 = Math.min(y1, floor.top + hh);
  let best = { x: wish.x, y: wish.y, over: Infinity, far: Infinity };
  const at = (x: number, y: number) => {
    let over = 0;
    for (const s of shape) {
      const box = { left: x + s.left - AIR, right: x + s.right + AIR, top: y + s.top - AIR, bottom: y + s.bottom + AIR };
      for (const a of avoid) over += shared(box, a);
    }
    const far = Math.hypot(x - wish.x, y - wish.y);
    if (over < best.over || (over === best.over && far < best.far)) best = { x, y, over, far };
  };
  // the wished spot itself (kept on the floor), then a grid over the whole floor
  at(Math.min(x1, Math.max(x0, wish.x)), Math.min(y1, Math.max(y0, wish.y)));
  for (let i = 0; i <= STEPS; i++) for (let j = 0; j <= STEPS; j++) at(x0 + ((x1 - x0) * i) / STEPS, y0 + ((y1 - y0) * j) / STEPS);
  return { x: best.x, y: best.y };
}
