import { describe, expect, it } from "vitest";
import { createSim } from "../core/sim";
import { FIRST_LEVEL } from "../levels/first";
import { follow, newRig } from "./camera";
import { moodAt, newMood, sectionsAt } from "./themes";

const DT = 1 / 60;
const gufi = (x: number, y = 0, grounded = true) => ({ ...createSim(FIRST_LEVEL).view.gufi, x, y, grounded });

describe("game camera", () => {
  it("does not climb with a jump, and follows a new floor", () => {
    const rig = newRig();
    follow(rig, gufi(20), FIRST_LEVEL, 16 / 9, 1, DT, true);
    for (let i = 0; i < 30; i++) follow(rig, gufi(20, 1.5, false), FIRST_LEVEL, 16 / 9, 1, DT, false);
    expect(rig.y).toBeCloseTo(0, 3);
    for (let i = 0; i < 200; i++) follow(rig, gufi(20, 1.5), FIRST_LEVEL, 16 / 9, 1, DT, false);
    expect(rig.y).toBeCloseTo(1.5, 1);
  });

  it("cuts on a respawn instead of travelling", () => {
    const rig = newRig();
    follow(rig, gufi(70), FIRST_LEVEL, 16 / 9, 1, DT, true);
    follow(rig, gufi(24), FIRST_LEVEL, 16 / 9, 1, DT, true);
    expect(Math.abs(rig.x - 24)).toBeLessThan(2);
  });

  it("keeps Gufi in view at both ends, on wide and narrow screens", () => {
    for (const aspect of [844 / 390, 16 / 9, 390 / 844]) {
      for (const x of [0.5, FIRST_LEVEL.width - 1]) {
        const rig = newRig();
        follow(rig, gufi(x), FIRST_LEVEL, aspect, 1, DT, true);
        expect(Math.abs(rig.x - x)).toBeLessThan((rig.height * aspect) / 2);
      }
    }
  });
});

describe("the air of each section", () => {
  it("changes without a step where two sections meet", () => {
    let last = moodAt(FIRST_LEVEL.sections, 0, newMood()).density;
    let shaft = moodAt(FIRST_LEVEL.sections, 0, newMood()).shaft;
    for (let x = 0; x <= FIRST_LEVEL.width; x += 0.05) {
      const m = moodAt(FIRST_LEVEL.sections, x, newMood());
      expect(Math.abs(m.density - last)).toBeLessThan(0.001);
      expect(Math.abs(m.shaft - shaft)).toBeLessThan(0.01);
      [last, shaft] = [m.density, m.shaft];
    }
  });

  it("holds the last section past the end of the level", () => {
    expect(sectionsAt(FIRST_LEVEL.sections, 999).b.id).toBe("bobby-corner");
  });
});
