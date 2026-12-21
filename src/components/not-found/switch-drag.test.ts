import { describe, expect, it } from "vitest";
import { DOWN, FLICK, GIVE, TRAVEL, UP, angleOf, dragAngle, shouldFlip, swept, velocity } from "./switch-drag";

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

  it("turns the light on past half the sweep", () => {
    expect(shouldFlip({ lit: false, swept: swept(DOWN, dragAngle(DOWN, -TRAVEL * 0.55)), vy: 0 })).toBe(true);
    expect(shouldFlip({ lit: false, swept: swept(DOWN, dragAngle(DOWN, -TRAVEL * 0.45)), vy: 0 })).toBe(false);
  });

  it("turns it on from a short flick up, but not from a twitch", () => {
    expect(shouldFlip({ lit: false, swept: swept(DOWN, dragAngle(DOWN, -TRAVEL * 0.25)), vy: -FLICK })).toBe(true);
    expect(shouldFlip({ lit: false, swept: swept(DOWN, dragAngle(DOWN, -TRAVEL * 0.05)), vy: -2 })).toBe(false);
    // a fast flick down never turns anything on
    expect(shouldFlip({ lit: false, swept: swept(DOWN, dragAngle(DOWN, -TRAVEL * 0.3)), vy: 2 })).toBe(false);
  });

  it("never turns the light off by dragging, nor on by dragging down", () => {
    expect(shouldFlip({ lit: true, swept: 1, vy: -3 })).toBe(false);
    expect(shouldFlip({ lit: false, swept: swept(DOWN, dragAngle(DOWN, 30)), vy: 1 })).toBe(false);
    expect(swept(DOWN, UP)).toBe(1);
    // counted from the grab: a rocker already pressed in (6°) still needs the same push
    expect(swept(6, 6 - (DOWN - UP) * 0.4)).toBeCloseTo(0.4);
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
