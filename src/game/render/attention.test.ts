import { describe, expect, it } from "vitest";
import { createSim, snapshot } from "../core/sim";
import { JOURNEY } from "../levels/journey";
import { gazeAt, interestOf, searching } from "./attention";

const view = snapshot(createSim(JOURNEY));
const at = (x: number, y: number, more = {}) => ({ ...view, ...more, gufi: { ...view.gufi, x, y, facing: 1 as const } });
const lift = JOURNEY.lifts.find((l) => l.toY - l.y > 5)!;
const placed = (y: number) => ({ lifts: view.lifts.map((l) => (l.id === lift.id ? { ...l, x: lift.x, y } : l)) });

describe("what Gufi looks at", () => {
  it("watches the platform he waits for, up and turned to it", () => {
    const v = at(lift.x - 2, lift.y, placed(lift.toY));
    const target = interestOf(JOURNEY, v);
    expect(target).toMatchObject({ x: lift.x + lift.w / 2, dread: false });
    const gaze = gazeAt(target, v, 0.4, true);
    expect(gaze.up).toBeLessThan(-0.3);
    expect(gaze.turn).toBeGreaterThan(0);
  });

  it("turns round for one that is behind him, but only when he stands", () => {
    const v = at(lift.x + lift.w + 2, lift.y, placed(lift.toY));
    expect(gazeAt(interestOf(JOURNEY, v), v, 0.8, true).turn).toBeLessThan(0);
    expect(gazeAt(interestOf(JOURNEY, v), v, 0.8, false)).toEqual({ turn: null, side: 0, up: 0 });
  });

  it("puts the dark before anything else once it is close, and glances back at it now and then on the run", () => {
    const behind = (d: number) => at(lift.x - 2, lift.y, { ...placed(lift.toY), dark: { x: lift.x - 2 - d, dir: 1 } });
    expect(interestOf(JOURNEY, behind(8))?.dread).toBe(false);
    const target = interestOf(JOURNEY, behind(4));
    expect(target?.dread).toBe(true);
    const turns = Array.from({ length: 400 }, (_, i) => gazeAt(target, { ...behind(4), time: i / 20 }, 0.8, false).turn);
    const looking = turns.filter((t) => t !== null);
    expect(looking.every((t) => t < 0)).toBe(true);
    expect(looking.length / turns.length).toBeGreaterThan(0.08);
    expect(looking.length / turns.length).toBeLessThan(0.3);
  });
});

describe("what can be pressed", () => {
  it("draws his eyes to a switch close by, and not from far", () => {
    const w = JOURNEY.switches.find((s) => s.id === "switch-quiet")!; // no lift near this one
    expect(interestOf(JOURNEY, at(w.x - 2, w.y))).toMatchObject({ x: w.x + w.w / 2, dread: false });
    expect(interestOf(JOURNEY, at(w.x - 9, w.y))?.x).not.toBe(w.x + w.w / 2);
  });
});

describe("standing with nothing to see", () => {
  it("waits before he looks for a way, then looks to both sides and up, and rests", () => {
    expect(searching(3.9)).toBeNull();
    expect(searching(4.5)!.turn).toBeLessThan(0);
    expect(searching(6.5)!.turn).toBeGreaterThan(0);
    expect(searching(7.6)!.up).toBeLessThan(-0.2);
    expect(searching(10)).toBeNull();
  });
});
