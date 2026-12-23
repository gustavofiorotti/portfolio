/** Seeded, so the scenery is the same on every visit. */
export type Random = { (): number; range(a: number, b: number): number; pick<T>(list: readonly T[]): T };

export function random(seed: number): Random {
  let s = (seed * 48271 + 11) % 2147483647;
  const next = () => (s = (s * 16807) % 2147483647) / 2147483647;
  return Object.assign(next, {
    range: (a: number, b: number) => a + (b - a) * next(),
    pick: <T,>(list: readonly T[]) => list[Math.floor(next() * list.length) % list.length],
  });
}
