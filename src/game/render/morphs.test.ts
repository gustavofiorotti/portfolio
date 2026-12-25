// @vitest-environment node
import { describe, expect, it } from "vitest";
import { JOURNEY } from "../levels/journey";
import { strokesOf } from "./morphs";
import { shineOf } from "./neon";

describe("the icons that turn", () => {
  it.each(JOURNEY.morphs!.map((m) => [m.id, m] as const))("%s: every part that holds him is drawn where it holds", (_, m) => {
    const strokes = strokesOf(m);
    for (const side of ["off", "on"] as const) m.parts.forEach((p, i) => {
      const at = p[side];
      const s = strokes[i][side];
      // what holds nobody is drawn behind him, or not at all
      if (!at) return expect(s.z < -1 || s.size === 0).toBe(true);
      expect(s).toMatchObject({ rz: 0, z: 0, size: 1 });
      expect(s.x).toBeCloseTo(at.x + at.w / 2);
      expect(s.y).toBeCloseTo(at.y + at.h / 2);
      expect(s.long).toBeCloseTo(at.w);
    });
  });
});

it("a tube shines whole while it is safe, stutters before it goes, and does not flicker for who asked for less motion", () => {
  expect(shineOf(true, 2, 0, false)).toBe(1);
  const warned = Array.from({ length: 40 }, (_, i) => shineOf(true, 0.4, i / 60, false));
  expect(new Set(warned).size).toBeGreaterThan(1);
  expect(new Set(Array.from({ length: 40 }, (_, i) => shineOf(true, 0.4, i / 60, true))).size).toBe(1);
  expect(shineOf(false, 1, 0, false)).toBe(0);
});
