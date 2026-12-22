import { describe, expect, it } from "vitest";
import { FALL, KNOCKS, LIT_MS, PRESS_AT, REACH_MS, SLAM_MS, fallKeyframes, handKeyframes, offDelay, planTopple, turnedFour } from "./bobby-slam";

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
  const letters = Array.from({ length: 16 }, (_, i) => ({ ...box(560 + i * 17, 480, 17, 36), key: 13 + i }));
  const home = box(630, 600, 180, 56);
  const floor = box(0, 0, 1440, 900);

  it("lays the 4 on the floor, turned on its side, inside the page", () => {
    const { fallen } = planTopple({ four, letters, home, page: floor, avoid: [] });
    expect(fallen.turn).toBeGreaterThan(80);
    const cy = (four.top + four.bottom) / 2 + fallen.dy;
    // lying down, its height is its old width
    expect(cy + 190 / 2).toBeLessThanOrEqual(900);
    expect(cy).toBeGreaterThan(home.bottom);
  });

  it("knocks every letter under the band it falls through, and only those, a few px and at most ~24°", () => {
    const { knocked, fallen } = planTopple({ four, letters, home, page: floor, avoid: [] });
    const landX = (four.left + four.right) / 2 + fallen.dx;
    const lo = Math.min(four.left, landX - 131) - 6;
    const hi = Math.max(four.right, landX + 131) + 6;
    const under = letters.filter((b) => (b.left + b.right) / 2 > lo && (b.left + b.right) / 2 < hi).map((b) => b.key);
    expect(Object.keys(knocked).map(Number).sort((a, b) => a - b)).toEqual(under);
    // more letters than knock patterns: the patterns repeat, nothing is left standing in the band
    expect(under.length).toBeGreaterThan(KNOCKS.length);
    for (const [drop, tilt] of Object.values(knocked)) {
      expect(drop).toBeLessThanOrEqual(12);
      expect(Math.abs(tilt)).toBeLessThanOrEqual(24);
    }
  });

  it("knocks the address before the button, both before it lands", () => {
    const t = planTopple({ four, letters, home, page: floor, avoid: [] });
    expect(t.knockAt).toBeGreaterThan(FALL.wobble);
    expect(t.knockAt).toBeLessThan(t.tiltAt);
    expect(t.tiltAt).toBeLessThan(t.landAt);
  });

  it("on a phone, lands clear of Bobby, the bowl and the button as it will hang", () => {
    const phoneFour = box(240, 163, 106, 147);
    const button = box(110, 414, 170, 56);
    const bobby = box(138, 642, 234, 180);
    const bowl = box(20, 740, 94, 82);
    // as the page gives them: sides that are getters, like a DOMRect's
    const rect = (b: ReturnType<typeof box>) => Object.create(b) as typeof b;
    const { fallen } = planTopple({ four: phoneFour, letters: [], home: rect(button), page: rect(box(0, 0, 390, 844)), avoid: [rect(bobby), rect(bowl)] });
    const x = 293 + fallen.dx;
    const y = 163 + 147 / 2 + fallen.dy;
    const parts = turnedFour(106, 147).map((p) => ({ left: x + p.left, right: x + p.right, top: y + p.top, bottom: y + p.bottom }));
    for (const lies of parts) for (const b of [bobby, bowl, button]) expect(lies.left < b.right && b.left < lies.right && lies.top < b.bottom && b.top < lies.bottom).toBe(false);
  });

  it("ends the fall exactly where the 4 stays", () => {
    const k = fallKeyframes({ dx: -100, dy: 300, turn: 96 });
    expect(k.at(-1)?.transform).toBe("translate(-100px, 300px) rotate(96deg)");
  });

  it("knocks the address and the message alike, whatever segment a letter is in, and skips hidden ones", () => {
    const line = (y: number, n: number, start: number) => Array.from({ length: n }, (_, i) => ({ ...box(540 + i * 17, y, 17, 30), key: start + i }));
    // gus.poke.site/en/egef, the message under it, and the other language's message (hidden, empty boxes)
    const address = line(480, 21, 0);
    const message = line(530, 30, 1000);
    const hidden = Array.from({ length: 30 }, (_, i) => ({ left: 0, right: 0, top: 0, bottom: 0, key: 2000 + i }));
    const { knocked } = planTopple({ four, letters: [...address, ...message, ...hidden], home, page: floor, avoid: [] });
    const keys = Object.keys(knocked).map(Number);
    // the host's letters and both path segments ("en" and "egef") are under the band
    expect(keys).toEqual(expect.arrayContaining([10, 14, 15, 17, 18, 19, 20]));
    expect(keys.some((k) => k >= 1000 && k < 2000)).toBe(true);
    expect(keys.some((k) => k >= 2000)).toBe(false);
  });
});
