/** One step of the faulty LED sign: hold `level` (0 dark … 1 fully lit) for `ms`. */
export type FlickerStep = { level: number; ms: number };

/** A defect in one digit of "404" (0, 1 or 2): the other two stay steady meanwhile. */
export type Burst = { digit: number; steps: FlickerStep[] };

/** The sign's digits. */
export const DIGITS = 3;

/** Start to start, two dark pulses are never closer than this: at most 2.5 blinks per second. */
export const MIN_BLINK_GAP_MS = 400;

/** Below this level a step counts as a blink (the sign reads as off). */
export const DARK_LEVEL = 0.3;

/**
 * One defect in one digit, followed by its quiet hold, ending lit: 1 to 3 short drops (each period
 * at least MIN_BLINK_GAP_MS) or a brownout that sags and recovers without going dark. Only one
 * digit fails at a time, so the whole sign never blinks at once. `digits` limits it to the first ones
 * (after the last 4 has fallen off the sign).
 */
export function planBurst(rand: () => number = Math.random, digits: number = DIGITS): Burst {
  const digit = Math.min(digits - 1, Math.floor(rand() * digits));
  const steps: FlickerStep[] = [];
  if (rand() < 0.3) {
    // brownout: the sign dims, catches, dims again, never a blink
    steps.push({ level: 0.5 + rand() * 0.15, ms: 220 + rand() * 260 });
    steps.push({ level: 0.85, ms: 90 + rand() * 80 });
    steps.push({ level: 0.55 + rand() * 0.15, ms: 160 + rand() * 200 });
  } else {
    const drops = 1 + Math.floor(rand() * 3);
    for (let i = 0; i < drops; i++) {
      const off = 50 + rand() * 90;
      steps.push({ level: 0.04 + rand() * 0.12, ms: off });
      steps.push({ level: 1, ms: MIN_BLINK_GAP_MS - off + rand() * 260 });
    }
  }
  steps.push({ level: 1, ms: 1800 + rand() * 3400 });
  return { digit, steps };
}

/** Times (ms from the first step) at which the sign goes dark, for checking the blink rate. */
export function blinkStarts(steps: FlickerStep[]): number[] {
  const starts: number[] = [];
  let t = 0;
  let wasDark = false;
  for (const { level, ms } of steps) {
    const dark = level < DARK_LEVEL;
    if (dark && !wasDark) starts.push(t);
    wasDark = dark;
    t += ms;
  }
  return starts;
}
