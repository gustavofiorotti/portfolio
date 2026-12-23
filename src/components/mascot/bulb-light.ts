/** How lit the bulb is (0..1), `ms` after the change: it catches, blinks once and stays; going off is plain. */
export function bulbLight(lit: boolean, ms: number): number {
  if (!lit) return Math.max(0, 1 - ms / 140);
  if (ms < 60) return ms / 60;
  if (ms < 130) return 0.35;
  return Math.min(1, 0.35 + (ms - 130) / 150);
}
