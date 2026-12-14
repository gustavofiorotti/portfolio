// Where Bobby's speech bubble goes on screen: over his head, kept inside the viewport. Thrown to
// an edge, it slides along it; against the top, it moves under him instead.
import { PPU } from "./ppu";

/** Room kept between the bubble and the screen's edges, in px. */
export const EDGE = 8;
/** Between the bubble and his head (or his feet, when it sits under him), in px. */
const GAP = 6;
/** From the point above his head (Layout.headY) to under his body, in world units. */
const HEAD_TO_FEET = 2.6;

/** Top-left corner (px) of a w×h bubble for a head at (headX, headY) on a W×H screen. */
export function placeBubble(headX: number, headY: number, w: number, h: number, W: number, H: number): { x: number; y: number } {
  const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), Math.max(lo, hi));
  const above = headY - GAP - h;
  const y = above >= EDGE ? above : headY + HEAD_TO_FEET * PPU + GAP;
  return { x: clamp(headX - w / 2, EDGE, W - w - EDGE), y: clamp(y, EDGE, H - h - EDGE) };
}
