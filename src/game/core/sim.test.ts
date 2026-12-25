import { describe, expect, it } from "vitest";
import { FIRST_LEVEL } from "../levels/first";
import { sweep } from "./physics";
import { reunionOf } from "./reunion";
import { createSim, hazardActive, NO_INPUT, respawn, snapshot, step, tokensTaken, type Input, type Sim } from "./sim";
import type { LevelData } from "./types";

const RIGHT: Input = { ...NO_INPUT, right: true };
const JUMP: Input = { ...NO_INPUT, jump: true };
const run = (sim: Sim, input: Input, seconds: number) => {
  for (let i = 0; i < Math.round(seconds * 60); i++) step(sim, input);
};
const place = (sim: Sim, x: number, y = 0) => Object.assign(sim.view.gufi, { x, y, vx: 0, vy: 0, grounded: true });
const flat = (over: Partial<LevelData> = {}): LevelData => ({
  ...FIRST_LEVEL,
  solids: [{ x: -50, y: -6, w: 100, h: 6, kind: "ground" }],
  hazards: [], boxes: [], tokens: [], checkpoints: [{ id: "s", x: 0, y: 0 }], start: { x: 0, y: 0 }, ...over,
});

/** Plays like a person who only looks one step ahead: always right, jumps at walls and edges, waits for sparks. */
function play(sim: Sim, limit = 120) {
  const { solids, hazards } = sim.level;
  let held = 0;
  for (let i = 0; i < limit * 60 && sim.endingFor === null; i++) {
    const g = sim.view.gufi;
    const front = g.x + 0.4;
    const walls = [...solids, ...sim.boxes];
    const blocked = walls.some((s) => s.x >= front - 0.05 && s.x - front < 0.06 && s.y < g.y + 0.9 && s.y + s.h > g.y + 0.01);
    const edge = !walls.some((s) => front - 0.2 >= s.x && front - 0.2 <= s.x + s.w && Math.abs(s.y + s.h - g.y) < 0.05);
    const sparks = hazards.find((h) => h.kind === "sparks" && h.x > g.x && h.x - front < 0.4);
    const wait = sparks !== undefined && (hazardActive(sparks, sim.view.time) || sim.view.time % sparks.period! > 1.6);
    if (held === 0 && g.grounded && !sim.jumpHeld && !g.pushing && (edge || (blocked && Math.abs(g.vx) < 0.01))) held = 30;
    step(sim, { left: false, right: !wait, jump: held > 0 });
    held = Math.max(0, held - 1);
  }
}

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
    const level = { ...FIRST_LEVEL, solids: [{ x: -50, y: -6, w: 200, h: 6, kind: "ground" as const }], hazards: [], boxes: [], start: { x: 0, y: 0 }, bobby: { x: 10, y: 0 } };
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

describe("a box out of the stretch it belongs to", () => {
  it("does not go back onto another box, and goes once that one is out of the way", () => {
    const level: LevelData = {
      ...FIRST_LEVEL, start: { x: 0, y: 0 }, bobby: { x: 80, y: 0 }, hazards: [], solids: [{ x: -50, y: -6, w: 200, h: 6, kind: "ground" }],
      sections: [{ id: "1", fromX: -50, toX: 12, theme: "under-page" }, { id: "2", fromX: 12, toX: 100, theme: "under-page" }],
      boxes: [{ id: "strayed", x: 5, y: 0, w: 1.2, h: 1.2 }, { id: "other", x: 8, y: 0, w: 1.2, h: 1.2 }],
    };
    const sim = createSim(level);
    const [strayed, other] = sim.boxes;
    strayed.x = 20;
    other.x = 5.6;
    run(sim, NO_INPUT, 3);
    expect(strayed.x).toBe(20);
    other.x = 8;
    run(sim, NO_INPUT, 0.1);
    expect(strayed.x).toBe(5);
  });
});

describe("snapshot", () => {
  it("does not change with the steps that follow", () => {
    const sim = createSim(FIRST_LEVEL);
    run(sim, RIGHT, 1);
    const kept = snapshot(sim);
    const copy = structuredClone(kept);
    run(sim, { ...RIGHT, jump: true }, 2);
    expect(kept).toEqual(copy);
    expect(sim.view.gufi.x).toBeGreaterThan(kept.gufi.x);
  });
});

describe("first level", () => {
  it("can be finished from start to end without dying", () => {
    const sim = createSim(FIRST_LEVEL);
    play(sim);
    expect(sim.endingFor).not.toBeNull();
    expect(sim.view.respawns).toBe(0);
    expect(tokensTaken(sim)).toBeGreaterThan(0);
    const { eat, eaten } = reunionOf(tokensTaken(sim));
    run(sim, NO_INPUT, 1);
    expect(sim.view.bobby.mood).toBe("happy"); // he is glad before there is any food
    run(sim, NO_INPUT, eat - 0.9);
    expect(sim.view.bobby.mood).toBe("eating");
    run(sim, NO_INPUT, eaten - eat);
    expect(sim.view.bobby.mood).toBe("happy");
  });

  it("Bobby sees him coming before he gets there", () => {
    const sim = createSim({ ...FIRST_LEVEL, hazards: [] });
    const { x, y } = FIRST_LEVEL.bobby;
    place(sim, x - 12, y);
    step(sim, NO_INPUT);
    expect(sim.view.bobby.mood).toBe("sad");
    place(sim, x - 6, y);
    step(sim, NO_INPUT);
    expect(sim.view.bobby).toMatchObject({ mood: "amazed", since: -1 });
  });

  it.each([[36, 0], [58.5, 0]])("the wall at %s cannot be climbed without the box", (wall) => {
    const sim = createSim({ ...FIRST_LEVEL, boxes: [] });
    place(sim, wall - 1);
    for (let i = 0; i < 600; i++) step(sim, { left: false, right: true, jump: i % 60 < 40 });
    expect(sim.view.gufi.x).toBeLessThan(wall);
  });

  it("the side token is reached from the top of the box", () => {
    const sim = createSim(FIRST_LEVEL);
    sim.boxes[0].x = 29.6;
    place(sim, 30.2, 1.2);
    for (let i = 0; i < 90; i++) step(sim, { left: false, right: i > 6, jump: i < 40 });
    expect(sim.view.tokens.find((t) => t.id === "t3")?.taken).toBe(true);
  });

  it("tells a pit from the current, takes its time over each, and a press of the button cuts it short", () => {
    const die = (kind: "pit" | "sparks", input = NO_INPUT) => {
      const sim = createSim(flat({ hazards: [{ id: "h", kind, x: -1, y: 0, w: 2, h: 1 }] }));
      step(sim, NO_INPUT);
      const { fate } = sim.view.gufi;
      run(sim, NO_INPUT, 1);
      step(sim, input);
      let seconds = 1;
      for (; sim.view.gufi.dead && sim.view.respawns === 0 && seconds < 9; seconds += 1 / 60) step(sim, NO_INPUT);
      return { fate, seconds };
    };
    expect(die("pit").fate).toBe("fall");
    expect(die("sparks").fate).toBe("shock");
    expect(die("sparks").seconds).toBeGreaterThan(2);
    expect(die("sparks", JUMP).seconds).toBeLessThan(1.6);
  });

  it("falling sends Gufi to the last checkpoint and keeps the tokens", () => {
    const sim = createSim(FIRST_LEVEL);
    place(sim, 12.6, 1);
    sim.view.tokens[0].taken = true;
    run(sim, NO_INPUT, 0.1);
    place(sim, 15.9);
    run(sim, NO_INPUT, 3);
    expect(sim.view.respawns).toBe(1);
    expect(sim.view.gufi).toMatchObject({ x: 12.5, y: 1, dead: false });
    expect(tokensTaken(sim)).toBe(1);
  });

  it("every checkpoint stands on solid ground, out of any hazard", () => {
    FIRST_LEVEL.checkpoints.forEach((c, i) => {
      const sim = createSim(FIRST_LEVEL);
      sim.checkpoint = i;
      respawn(sim);
      run(sim, NO_INPUT, 3);
      expect(sim.view.gufi).toMatchObject({ x: c.x, y: c.y, dead: false });
    });
  });
});
