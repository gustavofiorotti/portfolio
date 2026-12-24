import { describe, expect, it } from "vitest";
import { sweep } from "./physics";
import { createSim, NO_INPUT, snapshot, step, tokensTaken, type Input, type Sim } from "./sim";
import { flat } from "./test-level";

const RIGHT: Input = { ...NO_INPUT, right: true };
const JUMP: Input = { ...NO_INPUT, jump: true };
const run = (sim: Sim, input: Input, seconds: number) => {
  for (let i = 0; i < Math.round(seconds * 60); i++) step(sim, input);
};
const place = (sim: Sim, x: number, y = 0) => Object.assign(sim.view.gufi, { x, y, vx: 0, vy: 0, grounded: true });

describe("sweep", () => {
  it("stops at the obstacle and ignores what is not beside the body", () => {
    const body = { x: 0, y: 0, w: 1, h: 1 };
    expect(sweep(body, "x", 5, [{ x: 3, y: 0, w: 1, h: 1 }])).toBe(2);
    expect(sweep(body, "x", 5, [{ x: 3, y: 1, w: 1, h: 1 }])).toBe(5);
    expect(sweep(body, "y", -5, [{ x: 0, y: -3, w: 1, h: 1 }])).toBe(-2);
  });
});

describe("movement", () => {
  it("jumps about 1.6 m, and lower when the button is released early", () => {
    const peak = (hold: number) => {
      const sim = createSim(flat());
      let top = 0;
      for (let i = 0; i < 90; i++) {
        step(sim, i < hold ? JUMP : NO_INPUT);
        top = Math.max(top, sim.view.gufi.y);
      }
      return top;
    };
    expect(peak(60)).toBeGreaterThan(1.5);
    expect(peak(60)).toBeLessThan(1.7);
    expect(peak(4)).toBeLessThan(1);
  });

  it("does not jump again while the button is held", () => {
    const sim = createSim(flat());
    run(sim, JUMP, 1);
    run(sim, JUMP, 0.2);
    expect(sim.view.gufi.y).toBe(0);
  });

  it("the quickest tap still gives a jump that clears low sparks", () => {
    const sim = createSim(flat());
    let top = 0;
    for (let i = 0; i < 60; i++) {
      step(sim, i === 0 ? JUMP : NO_INPUT);
      top = Math.max(top, sim.view.gufi.y);
    }
    expect(top).toBeGreaterThan(0.6);
  });

  it("takes a moment to get going and to stop, and a hard landing costs speed", () => {
    const sim = createSim(flat());
    run(sim, RIGHT, 0.1);
    expect(sim.view.gufi.vx).toBeLessThan(2);
    run(sim, RIGHT, 0.5);
    expect(sim.view.gufi.vx).toBeCloseTo(4.4);
    run(sim, NO_INPUT, 0.1);
    expect(sim.view.gufi.vx).toBeGreaterThan(1.5);
    Object.assign(sim.view.gufi, { y: 3, vx: 4.4, vy: 0, grounded: false });
    while (!sim.view.gufi.grounded) step(sim, RIGHT);
    expect(sim.view.gufi.vx).toBeLessThan(3);
  });

  it("low sparks can be jumped, with room for a person's timing", () => {
    let cleared = 0;
    for (let at = -3; at < 0; at += 4.4 / 60) {
      const sim = createSim(flat({ start: { x: -8, y: 0 }, hazards: [{ id: "s", kind: "sparks", x: 0, y: 0, w: 0.9, h: 0.5 }] }));
      while (!sim.view.gufi.dead && sim.view.gufi.x < 3) step(sim, { ...RIGHT, jump: sim.view.gufi.x > at });
      if (!sim.view.gufi.dead) cleared++;
    }
    expect(cleared).toBeGreaterThanOrEqual(11); // frames: ~180 ms
  });

  it("records the landing", () => {
    const sim = createSim(flat());
    run(sim, JUMP, 1);
    expect(sim.view.gufi.landSpeed).toBeGreaterThan(8);
    expect(sim.view.gufi.sinceLand).toBeLessThan(0.5);
  });
});

describe("boxes", () => {
  it("pushes a box slower than running and stops when it is held by a wall", () => {
    const sim = createSim(flat({
      boxes: [{ id: "b", x: 1, y: 0, w: 1.2, h: 1.2 }],
      solids: [{ x: -50, y: -6, w: 100, h: 6, kind: "ground" }, { x: 4, y: 0, w: 1, h: 3, kind: "wall" }],
    }));
    run(sim, RIGHT, 1);
    expect(sim.view.gufi.pushing).toBe(true);
    expect(sim.view.gufi.mood).toBe("strain");
    expect(sim.boxes[0].x).toBeLessThan(3);
    run(sim, RIGHT, 2);
    expect(sim.boxes[0].x).toBeCloseTo(2.8);
    expect(sim.view.gufi.pushing).toBe(false);
  });

  it("goes back to where it started after falling into a pit", () => {
    const sim = createSim(flat({
      boxes: [{ id: "b", x: 1, y: 0, w: 1.2, h: 1.2 }],
      solids: [{ x: -50, y: -6, w: 53, h: 6, kind: "ground" }],
    }));
    sim.boxes[0].x = 5;
    run(sim, NO_INPUT, 2);
    expect(sim.boxes[0]).toMatchObject({ x: 1, y: 0 });
  });
});

describe("opening", () => {
  it("starts in the dark, and the light comes back by itself, little by little", () => {
    const sim = createSim(flat(), { dark: true });
    expect(sim.view).toMatchObject({ light: 0, gufi: { mood: "scared" } });
    run(sim, NO_INPUT, 3);
    expect(sim.view.light).toBeGreaterThan(0.2);
    expect(sim.view.light).toBeLessThan(0.35);
    expect(sim.view.gufi.mood).toBe("calm");
    run(sim, NO_INPUT, 9);
    expect(sim.view.light).toBe(1);
  });

  it("he can already walk and jump in the dark, and walking wakes the light sooner", () => {
    const walks = createSim(flat(), { dark: true }), waits = createSim(flat(), { dark: true });
    run(walks, { ...RIGHT, jump: true }, 0.2);
    expect(walks.view.gufi.y).toBeGreaterThan(0.5);
    run(walks, RIGHT, 2.8);
    run(waits, NO_INPUT, 3);
    expect(walks.view.light).toBeGreaterThan(waits.view.light + 0.1);
  });
});

describe("reaching Bobby in the air", () => {
  it("lands beside him, never inside", () => {
    const level = flat({ bobby: { x: 10, y: 0 } });
    for (const from of [5, 5.6, 6.2, 6.8, 7.4]) {
      const sim = createSim(level);
      place(sim, from);
      run(sim, { ...RIGHT, jump: true }, 0.3);
      run(sim, RIGHT, 2);
      expect(sim.endingFor).not.toBeNull();
      expect(Math.abs(sim.view.gufi.x - 10)).toBeGreaterThan(1.2);
    }
  });
});

describe("snapshot", () => {
  it("does not change with the steps that follow", () => {
    const sim = createSim(flat({ tokens: [{ id: "t", x: 8, y: 0.5 }] }));
    run(sim, RIGHT, 1);
    const kept = snapshot(sim);
    const copy = structuredClone(kept);
    run(sim, { ...RIGHT, jump: true }, 2);
    expect(kept).toEqual(copy);
    expect(sim.view.gufi.x).toBeGreaterThan(kept.gufi.x);
  });
});

describe("boxes, falls and the reunion", () => {
  it("a token over his reach is taken from the top of a box", () => {
    const level = flat({
      solids: [{ x: -50, y: -6, w: 200, h: 6, kind: "ground" }, { x: 31, y: 2.3, w: 2, h: 0.3, kind: "ledge" }],
      boxes: [{ id: "b", x: 29.6, y: 0, w: 1.2, h: 1.2 }],
      tokens: [{ id: "high", x: 32, y: 3.1 }],
    });
    const reach = (sim: Sim, y: number) => {
      place(sim, 30.2, y);
      for (let i = 0; i < 90; i++) step(sim, { left: false, right: i > 6, jump: i < 40 });
      return tokensTaken(sim);
    };
    expect(reach(createSim(level), 1.2)).toBe(1);
    expect(reach(createSim({ ...level, boxes: [] }), 0)).toBe(0);
  });

  it("falling sends Gufi to the last checkpoint and keeps the tokens", () => {
    const sim = createSim(flat({
      solids: [{ x: -50, y: -6, w: 65, h: 6, kind: "ground" }],
      tokens: [{ id: "t", x: 9, y: 0.5 }],
      checkpoints: [{ id: "s", x: 0, y: 0 }, { id: "edge", x: 12.5, y: 0 }],
    }));
    place(sim, 9);
    run(sim, NO_INPUT, 0.1);
    place(sim, 12.6);
    run(sim, NO_INPUT, 0.1);
    place(sim, 15.9);
    run(sim, NO_INPUT, 2.5);
    expect(sim.view.respawns).toBe(1);
    expect(sim.view.gufi).toMatchObject({ x: 12.5, y: 0, dead: false });
    expect(tokensTaken(sim)).toBe(1);
  });

  it("Bobby eats what he was brought, and then he is happy", () => {
    const sim = createSim(flat({ bobby: { x: 10, y: 0 }, tokens: [{ id: "t", x: 5, y: 0.5 }] }));
    run(sim, RIGHT, 3);
    expect(sim.endingFor).not.toBeNull();
    expect(sim.view.bobby).toMatchObject({ mood: "eating", joy: 1 });
    run(sim, NO_INPUT, 3);
    expect(sim.view.bobby.mood).toBe("happy");
  });
});
