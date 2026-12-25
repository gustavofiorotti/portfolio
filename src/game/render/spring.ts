/** A damped spring, stepped in small slices so a slow frame never makes it explode. */
export type Spring = { value: number; velocity: number };

export const spring = (value = 0): Spring => ({ value, velocity: 0 });

export function pull(s: Spring, target: number, stiffness: number, damping: number, dt: number) {
  let left = Math.min(dt, 0.1);
  while (left > 0) {
    const h = Math.min(left, 1 / 120);
    s.velocity += (-(s.value - target) * stiffness - s.velocity * damping) * h;
    s.value += s.velocity * h;
    left -= h;
  }
}

/** Frame-rate independent approach. */
export const ease = (from: number, to: number, rate: number, dt: number) => to + (from - to) * Math.exp(-rate * dt);
