import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { recut, sidesFor } from "./detail";

describe("how finely round things are cut", () => {
  it("leaves everything as drawn off phones", () => {
    const g = new THREE.TorusGeometry(1, 0.2, 10, 40);
    expect(sidesFor(0.05, 18, "full")).toBe(18);
    expect(recut(g, 1, "full")).toBe(g);
  });

  it("gives a big wheel more sides than a pin, and never more than asked", () => {
    expect(sidesFor(0.05, 18, "near")).toBe(6);
    expect(sidesFor(0.4, 30, "far")).toBeGreaterThan(sidesFor(0.15, 30, "far"));
    expect(sidesFor(1, 56, "far")).toBe(56);
    expect(sidesFor(40, 30, "far")).toBe(30);
  });

  it("keeps the size of what it cuts again", () => {
    const before = new THREE.TorusGeometry(1, 0.3, 14, 40), after = recut(new THREE.TorusGeometry(1, 0.3, 14, 40), 1, "near");
    before.computeBoundingBox();
    after.computeBoundingBox();
    expect(after.index!.count).toBeLessThan(before.index!.count);
    expect(after.boundingBox!.max.x).toBeCloseTo(before.boundingBox!.max.x, 1);
  });
});
