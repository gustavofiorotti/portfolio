/** The top of his fur in the stage, as a fraction of its width (9.1% of the ball, footer.css). */
const FUR_TOP = 0.0827;

/**
 * Where a toast goes (its top, px from the top of the screen) to sit right above the footer's Gufi,
 * 4 px under the credits so he has the rest of the gap to hop, or null when his face is not on
 * screen. `stage` is the box of .gufi-stage.
 */
export function aboveGufi(stage: { top: number; width: number }, screenW: number, screenH: number): number | null {
  const fur = stage.top + stage.width * FUR_TOP;
  const eyes = stage.top + stage.width * 0.2;
  // from the credits to his fur: the stage's margin in footer.css
  const room = Math.min(72, Math.max(48, screenW * 0.05));
  const top = fur - room + 4;
  return top > 80 && eyes < screenH ? top : null;
}
