import { describe, expect, it } from "vitest";
import { FALL, KNOCKS, LIT_MS, PRESS_AT, REACH_MS, SLAM_MS, fallKeyframes, handKeyframes, offDelay, planTopple } from "./bobby-slam";

const box = (left: number, top: number, width: number, height: number) => ({ left, top, right: left + width, bottom: top + height });

describe("bobby slam", () => {
  it("turns the light off a little after 1.2 s, sooner with reduced motion", () => {
    expect(offDelay(false, false)).toBe(LIT_MS + Math.round(REACH_MS * PRESS_AT));
    expect(offDelay(true, false)).toBe(LIT_MS + Math.round(SLAM_MS * PRESS_AT));
    expect(offDelay(false, true)).toBe(LIT_MS);
    expect(offDelay(false, false)).toBeLessThan(1800);
  });

  it("slams harder the second time: a deeper squash on the switch", () => {
    const squash = (k: Keyframe[]) => k.find((f) => f.offset === PRESS_AT)?.transform as string;
    expect(squash(handKeyframes(100, -20, false))).toContain("scale(1.12, 0.84)");
    expect(squash(handKeyframes(100, -20, true))).toContain("scale(1.28, 0.66)");
    // and the hand always comes back home
    expect(handKeyframes(100, -20, true).at(-1)?.transform).toBe("translate(0px, 0px) scale(1, 1)");
  });

  // a 1440 x 900 page: the last 4 at the right of the sign, the address under it, the button lower
  const four = box(800, 180, 190, 262);
  const letters = Array.from({ length: 16 }, (_, i) => box(560 + i * 17, 480, 17, 36));
  const home = box(630, 600, 180, 56);
  const floor = box(0, 0, 1440, 900);

  it("lays the 4 on the floor, turned on its side, inside the page", () => {
    const { fallen } = planTopple({ four, letters, home, floor, phone: false });
    expect(fallen.turn).toBeGreaterThan(80);
    const cy = (four.top + four.bottom) / 2 + fallen.dy;
    // lying down, its height is its old width
    expect(cy + 190 / 2).toBeLessThanOrEqual(900);
    expect(cy).toBeGreaterThan(home.bottom);
  });

  it("knocks only letters under its path, a few px and at most ~24°", () => {
    const { knocked } = planTopple({ four, letters, home, floor, phone: false });
    const hit = Object.keys(knocked).map(Number);
    expect(hit.length).toBeGreaterThan(0);
    expect(hit.length).toBeLessThanOrEqual(KNOCKS.length);
    expect(hit).not.toContain(0);
    for (const [drop, tilt] of Object.values(knocked)) {
      expect(drop).toBeLessThanOrEqual(12);
      expect(Math.abs(tilt)).toBeLessThanOrEqual(24);
    }
  });

  it("knocks the address before the button, both before it lands", () => {
    const t = planTopple({ four, letters, home, floor, phone: false });
    expect(t.knockAt).toBeGreaterThan(FALL.wobble);
    expect(t.knockAt).toBeLessThan(t.tiltAt);
    expect(t.tiltAt).toBeLessThan(t.landAt);
  });

  it("on a phone, lands to the left, clear of Bobby in the right corner", () => {
    const phoneFour = box(240, 300, 106, 147);
    const { fallen } = planTopple({ four: phoneFour, letters: [], home: null, floor: box(0, 0, 390, 844), phone: true });
    expect((phoneFour.left + phoneFour.right) / 2 + fallen.dx).toBeLessThan(150);
  });

  it("ends the fall exactly where the 4 stays", () => {
    const k = fallKeyframes({ dx: -100, dy: 300, turn: 96 });
    expect(k.at(-1)?.transform).toBe("translate(-100px, 300px) rotate(96deg)");
  });
});
