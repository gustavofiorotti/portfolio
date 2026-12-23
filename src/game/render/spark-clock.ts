/** The cable spits in quick bursts and then keeps quiet. Drawing and sound ask the same clock. */
const TICK = 0.12;
const CYCLE = 26;
const hash = (n: number) => {
  const s = Math.sin(n * 127.1) * 43758.5453;
  return s - Math.floor(s);
};

/** Which spit this is, so the same one is not used twice. */
export const sparkTick = (time: number) => Math.floor(time / TICK);

/** Whether the bare spot number `seed` (its order among the level's `cable-spark`) is spitting at `time`. */
export function sparksAt(seed: number, time: number): boolean {
  const tick = sparkTick(time);
  const cycle = Math.floor(tick / CYCLE);
  const from = Math.floor(hash(cycle + seed * 57) * (CYCLE - 6));
  const many = 2 + Math.floor(hash(cycle * 3 + seed * 91) * 4);
  const at = tick - cycle * CYCLE - from;
  return at >= 0 && at < many;
}
