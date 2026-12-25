import { describe, expect, it } from "vitest";
import { ARRIVAL, flight, flightHome } from "./arrival";

const from = { x: 60, y: 32, size: 30 };
const to = { x: 420, y: 520, size: 92 };

describe("the opening's flight", () => {
  it("starts exactly on the logo and ends exactly on the game's Gufi", () => {
    const a = flight(from, to, 0);
    expect(a).toMatchObject({ ...from, logo: 1, turn: 0, lean: 0, tall: 1, lids: 1, landed: false });
    const b = flight(from, to, ARRIVAL);
    expect(b.x).toBeCloseTo(to.x, 3);
    expect(b.y).toBeCloseTo(to.y, 3);
    expect(b.size).toBeCloseTo(to.size, 3);
    expect(b).toMatchObject({ turn: 1, landed: true });
    for (const v of [b.logo, b.lean, b.look, b.nod, b.trail.x, b.trail.y, b.tall - 1]) expect(v).toBeCloseTo(0, 3);
  });

  it("is one movement: nothing jumps between two frames", () => {
    let last = flight(from, to, 0);
    for (let s = 1 / 60; s <= ARRIVAL; s += 1 / 60) {
      const f = flight(from, to, s);
      expect(Math.hypot(f.x - last.x, f.y - last.y) / f.size).toBeLessThan(0.25);
      expect(f.size).toBeGreaterThanOrEqual(last.size - 1e-6);
      for (const k of ["logo", "turn", "look", "lean", "tall"] as const) expect(Math.abs(f[k] - last[k])).toBeLessThan(0.17);
      last = f;
    }
  });
});

describe("the flight back", () => {
  it("ends on the logo to the pixel, in its shape and its light, without a jump on the way", () => {
    expect(flightHome(from, to, 0)).toMatchObject({ ...from, logo: 1, tall: 1, lean: 0, look: 0, nod: 0, lids: 1, trail: { x: 0, y: 0 } });
    let last = flightHome(from, to, 1);
    expect(last.y).toBeCloseTo(to.y, 0);
    for (let left = 1; left >= 0; left -= 1 / 114) {
      const f = flightHome(from, to, left);
      expect(Math.hypot(f.x - last.x, f.y - last.y) / f.size).toBeLessThan(0.3);
      last = f;
    }
  });
});
