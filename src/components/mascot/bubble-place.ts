// Where Bobby's speech bubble goes on screen: over his head, kept inside the viewport. Thrown to
// an edge, it slides along it; against the top, it moves under him instead.
import { PPU } from "./ppu";

/** Room kept between the bubble and the screen's edges, in px. */
export const EDGE = 8;
/** Between the bubble and his head (or his feet, when it sits under him), in px. */
const GAP = 6;
/** From the point above his head (Layout.headY) to under his body, in world units. */
const HEAD_TO_FEET = 2.6;

type Rect = { left: number; top: number; right: number; bottom: number };

/** Out of the way of a control: beside it, on its left, or under it when the bubble does not fit there. */
function clear(at: { x: number; y: number }, w: number, h: number, c: Rect) {
  const apart = at.x + w + GAP <= c.left || at.x >= c.right + GAP || at.y + h + GAP <= c.top || at.y >= c.bottom + GAP;
  if (apart) return at;
  const x = c.left - GAP - w;
  return x >= EDGE ? { x, y: at.y } : { x: at.x, y: c.bottom + GAP };
}

/** Top-left corner (px) of a w×h bubble for a head at (headX, headY) on a W×H screen, never over `control`. */
export function placeBubble(headX: number, headY: number, w: number, h: number, W: number, H: number, control?: Rect): { x: number; y: number } {
  const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), Math.max(lo, hi));
  const above = headY - GAP - h;
  const y = above >= EDGE ? above : headY + HEAD_TO_FEET * PPU + GAP;
  const at = { x: clamp(headX - w / 2, EDGE, W - w - EDGE), y: clamp(y, EDGE, H - h - EDGE) };
  return control ? clear(at, w, h, control) : at;
}
