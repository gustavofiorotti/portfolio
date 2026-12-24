import { Object3D } from "three";
import { describe, expect, it } from "vitest";
import { Rebirth } from "./rebirth";

const placed = () => {
  const m = new Object3D();
  m.position.set(3, 1, 0);
  return m;
};

describe("coming back whole", () => {
  it("grows in from behind and ends exactly in its place", () => {
    const r = new Rebirth();
    r.begin();
    const first = placed();
    r.apply(first, { x: 1, y: 0.2 }, 0.05, false);
    expect(first.scale.x).toBeLessThan(0.4);
    expect(first.position.z).toBeLessThan(-0.5);
    let last = placed();
    for (let i = 0; i < 60; i++) r.apply((last = placed()), { x: 1, y: 0.2 }, 1 / 60, false);
    expect(last.scale.x).toBeCloseTo(1);
    expect(last.position.toArray()).toEqual([3, 1, 0]);
  });

  it("is simply there with reduced motion", () => {
    const r = new Rebirth(), m = placed();
    r.begin();
    r.apply(m, { x: 1, y: 0.2 }, 0.01, true);
    expect(m.scale.x).toBe(1);
    expect(m.position.toArray()).toEqual([3, 1, 0]);
  });
});
