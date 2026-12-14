// Which page blocks Bobby passes behind while he runs home. The canvas stays above the page;
// over a block he is behind he is drawn as if seen through frosted glass (DepthShade.tsx), so
// the block keeps its own look and his body still shows through it.

/** A block on screen, in viewport px, with its corner radius. */
export type Box = { left: number; top: number; right: number; bottom: number; radius: number };

/** Half the size of his body around its centre, in world units (fur and hands left out). */
const BODY_HALF = 0.9;
/** The body's centre sits this far below the point above his head (Layout.headY), in units. */
const HEAD_TO_BODY = 1.3;

/** Bobby's body on screen, from the point above his head the scene publishes. */
export function bodyBox(headX: number, headY: number, ppu: number): Box {
  const cy = headY + HEAD_TO_BODY * ppu;
  const h = BODY_HALF * ppu;
  return { left: headX - h, top: cy - h, right: headX + h, bottom: cy + h, radius: 0 };
}

/** His body, hands and fur around the body's centre, in world units. */
export const REACH = 1.8;

/** All of him on screen (body, hands and fur), from the point above his head. */
export function figureBox(headX: number, headY: number, ppu: number): Box {
  const cy = headY + HEAD_TO_BODY * ppu;
  const h = REACH * ppu;
  return { left: headX - h, top: cy - h, right: headX + h, bottom: cy + h, radius: 0 };
}

/** Share of his figure inside a block that brings its glass fully on. */
const FULL_INSIDE = 0.5;

/**
 * How much of a block's glass lies over him, from how far into it he is: 0 while his figure is
 * outside it, growing as he goes in, 1 once half of him is inside. Going behind a card is then a
 * fade tied to where he is, like coming out of it at home, instead of a sharp edge sweeping
 * across him as he crosses its border.
 */
export function glassDepth(block: Box, figure: Box): number {
  const w = Math.min(block.right, figure.right) - Math.max(block.left, figure.left);
  const h = Math.min(block.bottom, figure.bottom) - Math.max(block.top, figure.top);
  if (w <= 0 || h <= 0) return 0;
  const share = (w * h) / ((figure.right - figure.left) * (figure.bottom - figure.top));
  return Math.min(1, share / FULL_INSIDE);
}

export function overlaps(a: Box, b: Box): boolean {
  return a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
}

/** Whether the middle of his body lies on the block (a brush with its edge does not count). */
export function restsOn(block: Box, body: Box): boolean {
  const x = (body.left + body.right) / 2, y = (body.top + body.bottom) / 2;
  return x > block.left && x < block.right && y > block.top && y < block.bottom;
}

/**
 * The blocks he stays in front of. When he starts running home (front = null) these are the ones
 * he landed on, so a Bobby lying on a card does not sink into it. After that a block stays in
 * front only while his body still touches it: once he leaves it, it covers him like the rest,
 * and he passes behind every other block he crosses.
 */
export function frontBlocks<K>(front: ReadonlySet<K> | null, blocks: ReadonlyMap<K, Box>, body: Box): Set<K> {
  const next = new Set<K>();
  for (const [key, box] of blocks) {
    const keep = front === null ? restsOn(box, body) : front.has(key) && overlaps(box, body);
    if (keep) next.add(key);
  }
  return next;
}

/** Most blocks shaded at once (a fixed uniform array in the shader). About alone puts 6 on screen. */
export const MAX_SHADED = 16;

/** How fast a block's glass comes and goes (1/s): about 0.4 s either way. */
const FADE_RATE = 7;
/** Under this a block's glass counts as gone. */
export const FADE_GONE = 0.003;

/**
 * Moves each block's glass amount (0: he is in front of it, 1: he is fully behind its glass)
 * towards its target, so going behind a card and coming back out is a fade, not a cut. Blocks
 * without a target fade out, and are dropped once gone. Returns the largest amount left.
 */
export function fadeToward<K>(amounts: Map<K, number>, targets: ReadonlyMap<K, number>, dt: number): number {
  const k = 1 - Math.exp(-FADE_RATE * Math.max(0, dt));
  for (const key of targets.keys()) if (!amounts.has(key)) amounts.set(key, 0);
  let most = 0;
  for (const [key, a] of amounts) {
    const target = targets.get(key) ?? 0;
    const next = a + (target - a) * k;
    if (target === 0 && next < FADE_GONE) amounts.delete(key);
    else {
      amounts.set(key, next);
      most = Math.max(most, next);
    }
  }
  return most;
}

/** The blocks to frost on a W×H screen, with their amount, at most MAX_SHADED. */
export function shadedBlocks<K>(blocks: ReadonlyMap<K, Box>, amounts: ReadonlyMap<K, number>, width: number, height: number): { box: Box; amount: number }[] {
  const out: { box: Box; amount: number }[] = [];
  for (const [key, b] of blocks) {
    const amount = amounts.get(key) ?? 0;
    if (amount < FADE_GONE || b.right <= 0 || b.bottom <= 0 || b.left >= width || b.top >= height) continue;
    if (out.push({ box: b, amount }) === MAX_SHADED) break;
  }
  return out;
}
