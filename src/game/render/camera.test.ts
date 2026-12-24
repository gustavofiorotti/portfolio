import { describe, expect, it } from "vitest";
import { createSim } from "../core/sim";
import { JOURNEY } from "../levels/journey";
import { FIRST_LEVEL } from "../levels/first";
import { aim, follow, newCamera, newRig, onScreen } from "./camera";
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

  it("keeps him in the picture when the wind carries him far up", () => {
    const rig = newRig();
    follow(rig, gufi(20), FIRST_LEVEL, 16 / 9, 1, DT, true);
    for (let y = 0; y < 14; y += 8 * DT) {
      follow(rig, { ...gufi(20, y, false), vy: 8 }, FIRST_LEVEL, 16 / 9, 1, DT, false);
      expect(y + 1).toBeLessThan(rig.y + rig.offset + rig.height / 2);
    }
  });

  it("keeps him in the picture from a very low place to a very high one, and back, at any speed", () => {
    for (const aspect of [16 / 9, 844 / 390, 390 / 844]) {
      for (const speed of [6, 14, 26, -14, -26]) {
        const rig = newRig();
        const from = speed > 0 ? -10 : 18;
        follow(rig, gufi(20, from), FIRST_LEVEL, aspect, 1, DT, true);
        for (let i = 0; i * DT * Math.abs(speed) < 28; i++) {
          const y = from + i * DT * speed;
          // riding something (on his feet) or in the air
          follow(rig, { ...gufi(20, y, i % 2 === 0), vy: speed }, FIRST_LEVEL, aspect, 1, DT, false);
          expect(y + 1).toBeLessThan(rig.y + rig.offset + rig.height * 0.4);
          expect(y).toBeGreaterThan(rig.y + rig.offset - rig.height * 0.45);
        }
      }
    }
  });

  it("shows the dock over the buttons on a phone held sideways", () => {
    // game.css: 58 px of button, 8 of margin and half of the phone's own bar, 21
    const [width, height, buttons] = [844, 390, 58 + 8 + 11];
    for (const d of JOURNEY.docks!) for (let x = d.x; x <= d.x + d.n * d.w; x += d.w) {
      const rig = newRig(), camera = newCamera();
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      follow(rig, gufi(x, d.y), JOURNEY, camera.aspect, 0.86, DT, true);
      aim(camera, rig, 0, true);
      // the lower edge of an icon at rest
      expect(height - onScreen(camera, x, d.y - d.w, 0, width, height).y).toBeGreaterThan(buttons);
      // and still room over him for the highest jump from the highest icon
      expect(onScreen(camera, x, d.y + d.rise + 2.8, 0, width, height).y).toBeGreaterThan(0);
    }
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

describe("where Gufi is on screen", () => {
  it("measures him in CSS pixels, standing on his feet", () => {
    const camera = newCamera();
    camera.aspect = 2;
    camera.updateProjectionMatrix();
    aim(camera, { ...newRig(), x: 10, y: 0, height: 8, offset: 0.5 }, 0, true);
    const spot = onScreen(camera, 10, 0, 1, 1600, 800);
    expect(spot.x).toBeCloseTo(800, 0);
    expect(spot.y).toBeCloseTo(400, 0);
    expect(spot.size).toBeCloseTo(100, 0);
    // half the pixels, half of everything: it does not depend on the device's pixel ratio
    expect(onScreen(camera, 10, 0, 1, 800, 400).size).toBeCloseTo(spot.size / 2, 5);
  });
});
