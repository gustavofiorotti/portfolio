import { describe, expect, it } from "vitest";
import type { Solid } from "../../core/types";
import { massUnder } from "./ground";

const floor = (x: number, w: number, top: number): Solid => ({ x, y: top - 6, w, h: 6, kind: "ground" });

describe("what the floors stand on", () => {
  it("is solid all the way down where nothing is underneath", () => {
    expect(massUnder([floor(0, 40, 17)], 17, 0, 40)).toEqual([[0, 40, 34]]);
  });

  it("leaves the tunnels open, and closes them at both ends", () => {
    const solids = [floor(0, 40, 17), floor(10, 8, 6), floor(18, 6, 6)];
    expect(massUnder(solids, 17, 0, 40)).toEqual([[0, 10, 34], [10, 24, 7], [24, 40, 34]]);
  });
});
