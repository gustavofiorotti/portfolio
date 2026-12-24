import { describe, expect, it } from "vitest";
import { createSim, snapshot } from "../core/sim";
import { JOURNEY } from "../levels/journey";
import { gazeAt, interestOf } from "./attention";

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

  it("puts the dark before anything else, and glances back at it on the run", () => {
    const v = at(lift.x - 2, lift.y, { ...placed(lift.toY), dark: { x: lift.x - 9, dir: 1 }, time: 1.9 * 4 + 0.1 });
    const target = interestOf(JOURNEY, v);
    expect(target?.dread).toBe(true);
    expect(gazeAt(target, v, 0.8, false).turn).toBeLessThan(0);
    expect(gazeAt(target, { ...v, time: 1.9 * 4 + 1 }, 0.8, false).turn).toBeNull();
  });
});
