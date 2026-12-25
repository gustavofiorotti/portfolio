export type Leaf = {
  /** His middle, from the floor where he was flattened. */
  x: number;
  y: number;
  z: number;
  /** To a side, over himself, and turned: radians. */
  lean: number;
  pitch: number;
  turn: number;
  /** 0: flat on the floor; 1: standing, his flat side to us. */
  up: number;
  lids: number;
};

const smooth = (a: number, b: number, t: number) => {
  const k = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return k * k * (3 - 2 * k);
};

/** Meters in front of the way where the floor ends, and so where he can go down past it. */
const EDGE = 2.75;
/** One swing to a side, in seconds. */
const SWING = 0.62;

/**
 * Himself, pressed thin, `u` seconds after whatever flattened him let go: he peels off the floor, a
 * breath of air takes him up and towards us, and he goes down as leaves do, swinging from side to
 * side, past the edge of the floor and under everything. `out`: how far towards us he has to slide
 * first, when something still lies on him.
 */
export function leafAt(u: number, facing: number, out = 0): Leaf {
  const slides = smooth(0, 0.3, u);
  const t = Math.max(0, u - 0.28);
  const falls = Math.max(0, t - 0.62);
  const loose = smooth(0.25, 0.8, t);
  const swing = Math.sin((t / SWING) * Math.PI) * loose;
  const turn = Math.cos((t / SWING) * Math.PI) * loose;
  return {
    x: facing * swing * 0.95,
    // each swing ends a little higher than its middle
    y: 0.04 + Math.sin(smooth(0, 0.62, t) * Math.PI * 0.5) * 0.95 - falls * 1.35 - falls * falls * 0.75 + Math.abs(swing) * 0.26 * smooth(0.6, 1, t),
    z: out * slides + (EDGE - out) * smooth(0.1, 0.95, t),
    lean: -facing * swing * 0.62,
    pitch: turn * 0.42 * smooth(0.5, 1, t),
    turn: facing * turn * 0.4,
    up: smooth(0, 0.34, t),
    lids: Math.abs(t - 0.62) < 0.06 || Math.abs(t - 1.28) < 0.06 ? 0 : 1,
  };
}
