// Which page blocks Bobby passes behind while he runs home. The canvas stays above the page;
// over a block he is behind, only a ghost of him is drawn (DepthShade.tsx), so the block keeps
// its own look and his body still shows faintly "through" it.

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

/** Most blocks shaded at once (a fixed uniform array in the shader). About alone puts 6 on screen. */
export const MAX_SHADED = 16;

/** The blocks he is behind that show on a W×H screen, at most MAX_SHADED. */
export function shadedBlocks<K>(blocks: ReadonlyMap<K, Box>, front: ReadonlySet<K>, width: number, height: number): Box[] {
  const out: Box[] = [];
  for (const [key, b] of blocks) {
    if (front.has(key) || b.right <= 0 || b.bottom <= 0 || b.left >= width || b.top >= height) continue;
    if (out.push(b) === MAX_SHADED) break;
  }
  return out;
}
