/**
 * Where the things of Bobby's room go, in page px, around the HTML that must stay clear: the text
 * block (the 404 down to the home button) and Bobby in his corner. Pure numbers, so the rules (what a
 * phone leaves out, where a picture fits) are tested without WebGL; room-scene.ts turns them into 3D.
 */

export type Box = { l: number; r: number; t: number; b: number };
type Point = { x: number; y: number };

export type RoomInput = {
  /** The room's size (px). */
  W: number;
  H: number;
  /** A phone (< 768 px wide): the wall shows only above the 404, the rest is floor. */
  phone: boolean;
  text: Box;
  bobby: Box;
};

/** A picture on the wall: its middle, its width (px) and which one (0: Bobby and Gufi, 1: Bobby on Gufi). */
type Hang = Point & { w: number; which: 0 | 1 };

export type RoomLayout = {
  /** Around Bobby: the middle of his pouf on the floor, and the cushion's width; `rug`, the half width of the rug under it; `max` caps the cushion's width as drawn (px), null leaves it to the perspective. */
  bed: Point & { w: number; rug: number; max: number | null };
  /** His bowl on the floor; `half` (px) caps its half width on screen, null leaves it full size with spilled tokens. */
  bowl: Point & { half: number | null };
  /** The bag of tokens: standing at a foot point `h` px tall, or (desktop) at its natural size; null when it doesn't fit. */
  bag: (Point & { h: number | null }) | null;
  frames: Hang[];
  /** The pendant lamp's shade; hidden when the 404 reaches up to it. */
  lamp: Point & { shown: boolean };
};

/** Below this a picture is too small to read and is left out. */
export const MIN_FRAME = 60;
/** The thinnest band (px) between the home button and Bobby that still takes the bag on a phone. */
const MIN_BAND = 84;

const cx = (b: Box) => (b.l + b.r) / 2;

export function planRoom({ W, H, phone, text, bobby }: RoomInput): RoomLayout {
  const bw = bobby.r - bobby.l;
  const bh = bobby.b - bobby.t;
  // wider than all of him, hands too, and far enough up that he sits in it, not on it
  const w = bw * 1.16;
  // a phone on its side (landscape.css): the text in the middle, Bobby in the lower right
  const low = H < 600 && W > H;
  // on a page that low the pouf stands so near the camera that it was drawn almost twice his width, over the text
  const bed = { x: cx(bobby), y: bobby.t + bh * 0.81, w, rug: w * 0.64, max: low ? w * 1.1 : null };
  const left = Math.min(bobby.l, bed.x - bed.rug);
  // a tablet: the text runs almost edge to edge, so the bag and the bowl go on the floor under it,
  // side by side left of Bobby, and the side pictures are left out
  const narrow = !phone && text.l < 300;

  let bowl: RoomLayout["bowl"];
  let bag: RoomLayout["bag"] = null;
  if (low) {
    // the floor left of the text: the bag, and the bowl in front of it
    const h = Math.min(130, H * 0.36);
    bag = { x: W * 0.12, y: H - 34, h };
    bowl = { x: W * 0.12 + h * 0.36 + H * 0.17, y: H - 24, half: H * 0.12 };
  } else if (phone) {
    // the band between the button and Bobby: the bag stands in it if it is tall enough
    const band = { t: text.b + 14, b: bobby.t + bh * 0.08 };
    if (band.b - band.t >= MIN_BAND) bag = { x: W * 0.2, y: band.b - 4, h: Math.min(120, band.b - band.t) };
    // the floor left of Bobby, the bowl alone
    // (on the narrowest phones it laps over the rug's edge rather than shrink to a dot)
    const half = Math.max(14, left / 2 - 6);
    bowl = { x: Math.max(half + 4, left / 2 + 2), y: bobby.b - 30, half };
  } else if (narrow) {
    const foot = { x: Math.max(60, W * 0.1), y: H - 36 };
    bag = { ...foot, h: 130 };
    bowl = { x: (foot.x + 60 + left) / 2, y: H - 46, half: Math.min(78, (left - foot.x - 60) / 2 - 16) };
  } else {
    bag = { x: W * 0.11, y: H - 150, h: null };
    bowl = { x: W * 0.24, y: H - 64, half: null };
  }

  const frames: Hang[] = [];
  const hang = (x: number, y: number, w: number, which: 0 | 1) => {
    if (w >= MIN_FRAME) frames.push({ x, y, w, which });
  };
  if (low) {
    // either side of the text, over the bag and over Bobby
    const side = Math.min(150, H * 0.34, text.l * 0.6);
    hang(Math.max(W * 0.12, text.l / 2), H * 0.34, side, 0);
    hang(Math.min(W * 0.88, (text.r + W) / 2), H * 0.3, side * 0.82, 1);
  } else if (!phone && !narrow) {
    // either side of the text block, at the 404's height
    const side = Math.min(240, text.l * 0.62);
    hang(text.l / 2, text.t + side * 0.45, side, 0);
    hang((text.r + W) / 2, text.t + side * 0.62, side * 0.82, 1);
  } else {
    // the wall shows only above the 404: one picture between the logo and the 404, if it fits
    const top = 64;
    const h = text.t - 20 - top;
    if (h >= MIN_FRAME) hang(W / 2, top + h / 2, Math.min(118, h / 0.8, W * 0.34), 0);
  }

  // top right on a phone, top left (clear of the logo) on a wider screen
  const lamp = phone
    ? { x: W * 0.84, y: Math.min(52, text.t - 30), shown: text.t >= 84 }
    : { x: Math.max(270, W * 0.19), y: 70, shown: text.t >= 140 };

  return { bed, bowl, bag, frames, lamp };
}

/** Whether two boxes overlap (for the layout tests and the QA). */
export function overlaps(a: Box, b: Box): boolean {
  return a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b;
}
