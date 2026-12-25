import { describe, expect, it } from "vitest";
import { ANSWERS, CALLS, createCall, HUSH, NOD, nod, QUIET } from "./call";
import { createSim } from "./sim";
import { JOURNEY } from "../levels/journey";

const DT = 1 / 60;
const view = (gufi = {}, respawns = 0) => {
  const v = createSim(JOURNEY, { dark: true }).view;
  return { respawns, gufi: { ...v.gufi, grounded: true, vx: 0, dead: false, ...gufi } };
};
/** Runs `call` up to `until` seconds since the start and returns what each frame said. */
const run = (call: ReturnType<typeof createCall>, seconds: number, v = view()) =>
  Array.from({ length: Math.round(seconds / DT) }, () => call(DT, v));
const bows = (frames: ReturnType<typeof run>) => frames.some((f) => f.body.lean > 0.1);

describe("the call from the dark", () => {
  it("comes a moment after the landing, is answered while it is up, and goes away by itself", () => {
    const call = createCall();
    expect(run(call, CALLS - 0.1).some((f) => f.speaking)).toBe(false);
    const up = run(call, HUSH - CALLS);
    expect(up.at(-1)!.speaking).toBe(true);
    expect(bows(up)).toBe(true);
    run(call, 1);
    expect(run(call, 20).every((f) => f === QUIET)).toBe(true);
  });

  it("does not come back after a death or another place", () => {
    const call = createCall();
    run(call, CALLS + 0.5);
    expect(run(call, 10, view({}, 1)).every((f) => f === QUIET)).toBe(true);
    const died = createCall();
    run(died, CALLS + 0.5);
    run(died, 0.1, view({ dead: true }));
    expect(run(died, 10).every((f) => f === QUIET)).toBe(true);
  });

  it("whoever walks keeps their eyes on the way, and the answer waits for a stop", () => {
    const call = createCall();
    const walking = run(call, ANSWERS + 0.5, view({ vx: 4 }));
    expect(walking.every((f) => f.gaze === null && f.body.lean === 0)).toBe(true);
    expect(bows(run(call, NOD))).toBe(true);
  });

  it("does not bow into what he is walking against", () => {
    const call = createCall();
    const frames = Array.from({ length: Math.round(5 / DT) }, () => call(DT, view(), true));
    expect(frames.some((f) => f.speaking)).toBe(true);
    expect(frames.every((f) => f.gaze === null && f.body.lean === 0)).toBe(true);
  });

  it("walking off in the middle of the answer lets go of it without a jump", () => {
    const call = createCall();
    let last = run(call, ANSWERS + NOD * 0.5).at(-1)!;
    expect(last.body.lean).toBeGreaterThan(0.1);
    for (const f of run(call, 0.4, view({ vx: 4 }))) {
      expect(Math.abs(f.body.lean - last.body.lean)).toBeLessThan(0.05);
      last = f;
    }
    expect(Math.abs(last.body.lean)).toBeLessThan(0.01);
  });

  it("waits while the game is paused", () => {
    const call = createCall();
    run(call, CALLS + 0.2);
    for (let i = 0; i < 600; i++) expect(call(0, view()).speaking).toBe(true);
  });

  it("the answer starts and ends at rest", () => {
    for (const at of [0, 1]) expect(nod(at)).toEqual({ up: 0, lift: 0, lean: 0, tall: 0 });
  });
});
