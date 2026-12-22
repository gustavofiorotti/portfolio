import { describe, expect, it } from "vitest";
import { coatGeometry } from "./gufi-coat";

const COUNT = 4000;

describe("coatGeometry", () => {
  it("grows no strand below the cut, and about the share of the ball above it", () => {
    const g = coatGeometry(COUNT, 21, 0.1);
    const dir = g.getAttribute("aDir");
    expect(dir.count).toBe(g.instanceCount);
    for (let i = 0; i < dir.count; i++) expect(dir.getY(i)).toBeGreaterThanOrEqual(0.1);
    // a sphere's area is even along its height: (1 - 0.1) / 2
    expect(g.instanceCount / COUNT).toBeCloseTo(0.45, 2);
  });

  it("gives every strand a unit root and a unit axis across it, at the pole too", () => {
    const g = coatGeometry(COUNT, 21, 0.1);
    const dir = g.getAttribute("aDir");
    const b1 = g.getAttribute("aB1");
    for (let i = 0; i < dir.count; i++) {
      expect(Math.hypot(dir.getX(i), dir.getY(i), dir.getZ(i))).toBeCloseTo(1, 4);
      expect(Math.hypot(b1.getX(i), b1.getY(i), b1.getZ(i))).toBeCloseTo(1, 4);
      expect(dir.getX(i) * b1.getX(i) + dir.getY(i) * b1.getY(i) + dir.getZ(i) * b1.getZ(i)).toBeCloseTo(0, 4);
    }
  });

  it("is the same coat every time for a seed", () => {
    expect(coatGeometry(200, 21, 0.1).getAttribute("aRnd").array).toEqual(coatGeometry(200, 21, 0.1).getAttribute("aRnd").array);
  });
});
