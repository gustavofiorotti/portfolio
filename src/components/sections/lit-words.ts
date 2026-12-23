/**
 * Text that lights up word by word as the page scrolls (LitText.tsx). A word lights while it crosses a
 * line near the bottom of the screen (LINE, or PHONE_LINE on phones), a few at a time; before that it waits, dimmed.
 */

/** The reading line, from the top of the screen (0 … 1). */
const LINE = 0.72;
/** On phones the text fills the screen: the line sits lower, so what is being read is already lit. */
const PHONE_LINE = 0.9;
/** Up to this width (px) the screen is a phone's (the bio's smaller type starts here too, About.tsx). */
const PHONE = 720;
/** Words lighting at the same time. */
const TRAIL = 6;
/** Where the header's "About" link leaves the text, from the top of the screen (px). */
const LANDING = 190;
/** A waiting word, dimmed (Gustavo's pick, 22/12: 2.5:1 on the light card, 3.4:1 on the dark one; it only lasts until it is scrolled to). */
export const DIM = 0.4;

/** How much of the text has lit (0 … 1) with its box at `top`, `height` px tall, in a screen `screen` px high and `width` px wide. */
export function litProgress(top: number, height: number, screen: number, width = Infinity) {
  const line = screen * (width <= PHONE ? PHONE_LINE : LINE);
  // text that fits on the screen is all lit by the time the header's link lands on it
  const range = height + LANDING <= screen ? Math.min(height, line - LANDING) : height;
  return (line - top) / Math.max(1, range);
}

/** The opacity (DIM … 1) of word `i` of `count`. */
export function wordOpacity(progress: number, i: number, count: number) {
  const lit = Math.min(1, Math.max(0, (progress * (count + TRAIL) - i) / TRAIL));
  return DIM + (1 - DIM) * lit;
}
