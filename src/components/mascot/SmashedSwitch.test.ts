import { describe, expect, it } from "vitest";
import { area, fracture } from "./SmashedSwitch";
import { PLATE, WELL } from "./switch-model";

describe("the broken switch", () => {
  it("is the whole plate in pieces: nothing missing, nothing twice, nothing over the well", () => {
    const pieces = fracture();
    expect(pieces.length).toBeGreaterThan(20);
    const corners = (4 - Math.PI) * PLATE.r ** 2;
    const plate = PLATE.w * PLATE.h - corners - WELL.w * WELL.h;
    const sum = pieces.reduce((s, p) => s + area(p), 0);
    expect(Math.abs(sum - plate) / plate).toBeLessThan(0.015);
    for (const p of pieces) {
      const x = p.reduce((s, q) => s + q[0], 0) / p.length, y = p.reduce((s, q) => s + q[1], 0) / p.length;
      expect(Math.abs(x) < WELL.w / 2 && Math.abs(y) < WELL.h / 2).toBe(false);
    }
  });
});
