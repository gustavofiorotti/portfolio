// Which page blocks Bobby passes behind while he runs home, and the canvas mask that draws it.
// The canvas stays above the page; over a block he is behind, only a ghost of him is drawn, so
// the block keeps its own look and his body still shows faintly "through" it.

/** A block on screen, in viewport px, with its corner radius. */
export type Box = { left: number; top: number; right: number; bottom: number; radius: number };

/** How much of Bobby still shows over a block he is behind (0 hides him, 1 is fully in front). */
export const GHOST = 0.35;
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

const r = (n: number) => Math.round(n * 10) / 10;

/**
 * CSS mask for the canvas: fully drawn everywhere except the blocks he is behind, where only
 * GHOST of him shows. Rounded corners follow the blocks'. Returns "none" with nothing to cover.
 */
export function depthMask(width: number, height: number, behind: readonly Box[]): string {
  const holes = behind
    .filter((b) => b.right > 0 && b.bottom > 0 && b.left < width && b.top < height)
    .map(
      (b) =>
        `<rect x="${r(b.left)}" y="${r(b.top)}" width="${r(b.right - b.left)}" height="${r(b.bottom - b.top)}" rx="${r(b.radius)}" fill="black" fill-opacity="${1 - GHOST}"/>`,
    );
  if (holes.length === 0) return "none";
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">` +
    `<mask id="m"><rect width="100%" height="100%" fill="white"/>${holes.join("")}</mask>` +
    `<rect width="100%" height="100%" fill="black" mask="url(#m)"/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}
