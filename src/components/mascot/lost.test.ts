import { describe, expect, it } from "vitest";
import { bringHome, OUT_MAX } from "./lost";
import { createThrow, MAX_THROW, step } from "./throw";

const run = (th: ReturnType<typeof createThrow>, seconds: number, move: boolean) => {
  const lost = { out: 0 };
  let saved = false;
  for (let t = 0; t < seconds; t += 1 / 60) {
    if (move) step(th, 1 / 60, t, { left: -28, right: 2, floor: -22 });
    saved = bringHome(lost, th, { walk: 0 }, 1 / 60) || saved;
  }
  return saved;
};

describe("bringHome", () => {
  it("leaves the wildest throw alone: he gets home by himself", () => {
    const th = { ...createThrow(), mode: "flying" as const, x: -28, y: 20, vy: MAX_THROW };
    expect(run(th, 20, true)).toBe(false);
    expect(th.mode).toBe("home");
  });
  it("ends a throw that never ends, but never pulls him out of a hand", () => {
    const stuck = { ...createThrow(), mode: "running" as const, x: -90 };
    expect(run(stuck, OUT_MAX + 1, false)).toBe(true);
    expect([stuck.mode, stuck.x]).toEqual(["home", 0]);
    const held = { ...createThrow(), mode: "held" as const, x: -5 };
    expect(run(held, OUT_MAX + 5, false)).toBe(false);
    expect(held.mode).toBe("held");
  });
  it("repairs broken numbers", () => {
    const th = { ...createThrow(), mode: "flying" as const, x: NaN };
    const layout = { walk: NaN };
    expect(bringHome({ out: 0 }, th, layout, 0.016)).toBe(true);
    expect([th.mode, th.x, layout.walk]).toEqual(["home", 0, 0]);
  });
});
