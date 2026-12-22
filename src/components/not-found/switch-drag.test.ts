import { describe, expect, it } from "vitest";
import { DOWN, FLICK, FLIP_AT, FLIP_NOW, GIVE, TRAVEL, UP, angleOf, dragAngle, regrip, shouldFlip, swept, velocity } from "./switch-drag";

describe("switch-drag", () => {
  it("moves the rocker 1:1 with the pointer over the sweep", () => {
    expect(dragAngle(DOWN, 0)).toBe(DOWN);
    expect(dragAngle(DOWN, -TRAVEL / 2)).toBeCloseTo(0);
    expect(dragAngle(DOWN, -TRAVEL)).toBeCloseTo(UP);
  });

  it("gives like rubber past either end, never more than GIVE", () => {
    const past = dragAngle(DOWN, 10);
    expect(past).toBeGreaterThan(DOWN);
    expect(past - DOWN).toBeLessThan(10 * ((DOWN - UP) / TRAVEL));
    expect(dragAngle(DOWN, 5000)).toBeLessThan(DOWN + GIVE);
    expect(dragAngle(DOWN, -5000)).toBeGreaterThan(UP - GIVE);
    // pulling further always moves it a little further
    expect(dragAngle(DOWN, 40)).toBeGreaterThan(dragAngle(DOWN, 20));
  });

  it("turns the light on from a light pull: a third of the way up", () => {
    // 15 px of a 40 px sweep is enough; the click slop counts, travel is from the press
    expect(FLIP_AT).toBeLessThanOrEqual(0.35);
    expect(shouldFlip({ lit: false, swept: swept(-15), vy: 0 })).toBe(true);
    expect(shouldFlip({ lit: false, swept: swept(-12), vy: 0 })).toBe(false);
  });

  it("turns it on from a brisk pull up, but not from a twitch", () => {
    expect(FLICK).toBeLessThanOrEqual(0.25);
    expect(shouldFlip({ lit: false, swept: swept(-8), vy: -0.25 })).toBe(true);
    expect(shouldFlip({ lit: false, swept: swept(-2), vy: -2 })).toBe(false);
    // a fast flick down never turns anything on
    expect(shouldFlip({ lit: false, swept: swept(-10), vy: 2 })).toBe(false);
  });

  it("turns it on during the drag most of the way up", () => {
    expect(FLIP_NOW).toBeLessThanOrEqual(0.7);
    expect(swept(-TRAVEL * 0.7)).toBeGreaterThanOrEqual(FLIP_NOW);
  });

  it("turns the light off the same way, pulled down", () => {
    expect(swept(15, true)).toBe(15 / TRAVEL);
    expect(shouldFlip({ lit: true, swept: swept(15, true), vy: 0 })).toBe(true);
    expect(shouldFlip({ lit: true, swept: swept(12, true), vy: 0 })).toBe(false);
    expect(shouldFlip({ lit: true, swept: swept(8, true), vy: 0.25 })).toBe(true);
    // pushing a lit switch further up does nothing
    expect(swept(-30, true)).toBe(0);
    expect(shouldFlip({ lit: true, swept: 0, vy: -3 })).toBe(false);
  });

  it("grips the rocker again when the pointer goes far past an end", () => {
    // within the sweep the grip stays put
    expect(regrip(DOWN, 300, 290)).toBe(300);
    // 100 px past the lit end, coming back moves the rocker within a few px, not after 100
    const y0 = regrip(UP, 300, 200);
    expect(dragAngle(UP, 220 - y0)).toBeGreaterThan(UP);
  });

  it("never turns it on by dragging down", () => {
    expect(swept(30)).toBe(0);
    expect(shouldFlip({ lit: false, swept: swept(30), vy: 1 })).toBe(false);
    expect(swept(-TRAVEL)).toBe(1);
  });

  it("reads the rocker's angle from a computed transform, so a grab mid-spring doesn't jump", () => {
    const a = (7 * Math.PI) / 180;
    const m = `matrix3d(1, 0, 0, 0, 0, ${Math.cos(a)}, ${Math.sin(a)}, 0, 0, ${-Math.sin(a)}, ${Math.cos(a)}, 0, 0, 0, 0, 1)`;
    expect(angleOf(m, 99)).toBeCloseTo(7);
    expect(angleOf("none", DOWN)).toBe(DOWN);
    expect(angleOf("", UP)).toBe(UP);
  });

  it("measures the release velocity over the last moments only", () => {
    expect(velocity([])).toBe(0);
    expect(velocity([{ y: 0, t: 0 }])).toBe(0);
    // an old slow start, then a quick flick up
    expect(velocity([{ y: 100, t: 0 }, { y: 98, t: 400 }, { y: 80, t: 440 }, { y: 60, t: 460 }])).toBeCloseTo(-38 / 60);
  });
});
