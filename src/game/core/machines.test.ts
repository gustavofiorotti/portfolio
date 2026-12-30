import { describe, expect, it } from "vitest";
import { FIRST_LEVEL } from "../levels/first";
import { rollerAt } from "./machines";
import { createSim, hazardActive, NO_INPUT, respawn, step, type Input, type Sim } from "./sim";
import type { LevelData } from "./types";

const RIGHT: Input = { ...NO_INPUT, right: true };
const run = (sim: Sim, input: Input, seconds: number) => {
  for (let i = 0; i < Math.round(seconds * 60); i++) step(sim, input);
};
const flat = (over: Partial<LevelData> = {}): LevelData => ({
  ...FIRST_LEVEL,
  solids: [{ x: -50, y: -6, w: 200, h: 6, kind: "ground" }],
  hazards: [], boxes: [], tokens: [], checkpoints: [{ id: "s", x: 0, y: 0 }], start: { x: 0, y: 0 }, ...over,
});

describe("crumbling floor", () => {
  const level = flat({
    solids: [{ x: -50, y: -6, w: 50.5, h: 6, kind: "ground" }],
    crumbles: [{ id: "c", x: 0.5, y: -0.3, w: 3, h: 0.3 }],
  });
  it("shakes, falls with him and is back later", () => {
    const sim = createSim(level);
    Object.assign(sim.view.gufi, { x: 2, y: 0 });
    run(sim, NO_INPUT, 0.2);
    expect(sim.view.crumbles[0].shaking).toBe(true);
    expect(sim.view.gufi.y).toBe(0);
    run(sim, NO_INPUT, 0.6);
    expect(sim.view.crumbles[0]).toMatchObject({ shaking: false, broken: true, butted: false });
    expect(sim.view.crumbles[0].y).toBeLessThan(-0.5);
    expect(sim.view.gufi.y).toBeLessThan(-0.5);
    run(sim, NO_INPUT, 4);
    expect(sim.view.crumbles[0].y).toBe(-0.3);
  });
  it("can be crossed by whoever keeps running", () => {
    const sim = createSim(flat({
      solids: [{ x: -50, y: -6, w: 50.5, h: 6, kind: "ground" }, { x: 2.5, y: -6, w: 50, h: 6, kind: "ground" }],
      crumbles: [{ id: "c", x: 0.5, y: -0.3, w: 2, h: 0.3 }],
    }));
    Object.assign(sim.view.gufi, { x: -3 });
    run(sim, RIGHT, 2);
    expect(sim.view.gufi).toMatchObject({ y: 0, dead: false });
    expect(sim.view.gufi.x).toBeGreaterThan(4);
  });
});

describe("a door someone opens for him", () => {
  it("opens once he has waited close to it, and stays open", () => {
    const sim = createSim(flat({ doors: [{ id: "d", x: 8, y: 0, w: 0.5, h: 3, opensNear: 3 }] }));
    run(sim, NO_INPUT, 3);
    expect(sim.view.doors[0].open).toBe(0);
    Object.assign(sim.view.gufi, { x: 6.5 });
    run(sim, NO_INPUT, 1.4);
    expect(sim.view.doors[0].open).toBe(0);
    run(sim, NO_INPUT, 1);
    expect(sim.view.doors[0].open).toBe(1);
    Object.assign(sim.view.gufi, { x: 0 });
    run(sim, NO_INPUT, 2);
    expect(sim.view.doors[0].open).toBe(1);
  });
});

describe("door and plate", () => {
  const level = flat({
    boxes: [{ id: "b", x: 1, y: 0, w: 1.2, h: 1.2 }],
    plates: [{ id: "p", x: 3, y: 0, w: 1.4, door: "d" }],
    doors: [{ id: "d", x: 8, y: 0, w: 0.5, h: 3 }],
  });
  it("stays shut without weight and open under a box", () => {
    const shut = createSim({ ...level, boxes: [] });
    Object.assign(shut.view.gufi, { x: 5 });
    run(shut, RIGHT, 2);
    expect(shut.view.gufi.x).toBeCloseTo(7.6);

    const sim = createSim(level);
    while (sim.boxes[0].x < 3.1) step(sim, RIGHT);
    run(sim, NO_INPUT, 1);
    expect(sim.view.plates[0].down).toBe(true);
    expect(sim.view.doors[0].open).toBe(1);
    Object.assign(sim.view.gufi, { x: 6 });
    run(sim, RIGHT, 2);
    expect(sim.view.gufi.x).toBeGreaterThan(9);
  });
  it("closes when he steps off, on top of him too", () => {
    const sim = createSim({ ...level, boxes: [] });
    Object.assign(sim.view.gufi, { x: 3.7 });
    run(sim, NO_INPUT, 1);
    expect(sim.view.doors[0].open).toBe(1);
    Object.assign(sim.view.gufi, { x: 8.2 });
    run(sim, NO_INPUT, 1);
    expect(sim.view.gufi).toMatchObject({ dead: true, fate: "box" });
    expect(sim.view.doors[0].open).toBe(0);
    run(sim, NO_INPUT, 3);
    expect(sim.view).toMatchObject({ respawns: 1, gufi: { dead: false, x: 0 } });
  });
  it("shoves aside whoever has only an edge under it, and waits for a box", () => {
    const sim = createSim({ ...level, boxes: [] });
    sim.machines.doors[0] = 1;
    Object.assign(sim.view.gufi, { x: 7.7 });
    run(sim, NO_INPUT, 1);
    expect(sim.view.gufi.dead).toBe(false);
    expect(sim.view.gufi.x).toBeCloseTo(7.6);
    expect(sim.view.doors[0].open).toBe(0);
    const held = createSim({ ...level, boxes: [{ id: "b", x: 7.6, y: 0, w: 1.2, h: 1.2 }] });
    held.machines.doors[0] = 1;
    run(held, NO_INPUT, 1);
    expect(held.view.doors[0].open).toBeGreaterThan(0.35);
  });
});

describe("rollers", () => {
  const roller = { id: "r", y: 0, r: 0.45, fromX: 10, toX: -10, speed: 4, every: 6 };
  it("travels, disappears and comes again", () => {
    expect(rollerAt(roller, 1)).toEqual({ x: 6, y: 0.45, active: true });
    expect(rollerAt(roller, 5.5).active).toBe(false);
    expect(rollerAt(roller, 7).x).toBe(6);
    expect(rollerAt({ ...roller, delay: 2 }, 1).active).toBe(false);
  });
  it("hits who stands there and misses who jumps", () => {
    const still = createSim(flat({ rollers: [roller] }));
    run(still, NO_INPUT, 2.6);
    expect(still.view.gufi.dead).toBe(true);
    const jumps = createSim(flat({ rollers: [roller] }));
    for (let i = 0; i < 200; i++) step(jumps, { ...NO_INPUT, jump: i > 132 && i < 160 });
    expect(jumps.view.gufi.dead).toBe(false);
    expect(jumps.view.respawns).toBe(0);
  });
});

describe("the dark", () => {
  const level = flat({
    chases: [{ id: "n", triggerX: 5, startX: -4, endX: 40, speed: 4 }],
    checkpoints: [{ id: "a", x: 0, y: 0 }, { id: "b", x: 20, y: 0 }, { id: "c", x: 45, y: 0 }],
  });
  it("starts at the trigger, scares him up close and catches who stops", () => {
    const sim = createSim(level);
    run(sim, NO_INPUT, 1);
    expect(sim.view.dark).toBeNull();
    while (sim.view.gufi.x < 6) step(sim, RIGHT);
    expect(sim.view.dark).not.toBeNull();
    run(sim, NO_INPUT, 1.5);
    expect(sim.view.gufi.mood).toBe("scared");
    run(sim, NO_INPUT, 2.5);
    run(sim, NO_INPUT, 1.5);
    expect(sim.view.respawns).toBe(1);
    // it knows him now: back before the trigger, it does not wait for him to cross it again
    expect(sim.view.dark).not.toBeNull();
  });
  it("is outrun by whoever keeps running, and does not come back", () => {
    const sim = createSim(level);
    run(sim, RIGHT, 16);
    expect(sim.view.respawns).toBe(0);
    expect(sim.view.dark).toBeNull();
    respawn(sim);
    run(sim, NO_INPUT, 1);
    expect(sim.view.dark).toBeNull();
  });
  it("is on its way when he starts again halfway, also if he stands still", () => {
    const sim = createSim(level);
    sim.checkpoint = 1;
    respawn(sim);
    const { x } = sim.view.gufi;
    step(sim, NO_INPUT);
    expect(x - sim.view.dark!.x).toBeGreaterThan(9.5);
    run(sim, NO_INPUT, 1);
    expect(sim.view.gufi.dead).toBe(false);
    expect(x - sim.view.dark!.x).toBeLessThan(5.5);
    run(sim, NO_INPUT, 1.5);
    expect(sim.view.gufi).toMatchObject({ dead: true, fate: "dark" });
  });
});

it("hazards can start in the middle of their cycle", () => {
  const h = { id: "s", kind: "sparks" as const, x: 0, y: 0, w: 1, h: 1, period: 2, onFor: 1 };
  expect(hazardActive(h, 0)).toBe(true);
  expect(hazardActive({ ...h, phase: 1 }, 0)).toBe(false);
});

describe("a way that folds back", () => {
  const level = flat({
    chases: [{ id: "back", triggerX: 10, startX: 16, endX: -10, speed: 3, fromY: -1, toY: 3 }],
    checkpoints: [{ id: "s", x: 0, y: 0 }, { id: "turn", x: 9, y: 0, facing: -1 }],
  });
  const LEFT: Input = { ...NO_INPUT, left: true };
  it("the dark comes from the right, and can be outrun to the left", () => {
    const sim = createSim(level);
    Object.assign(sim.view.gufi, { x: 9.5 });
    step(sim, NO_INPUT);
    expect(sim.view.dark).toMatchObject({ dir: -1 });
    run(sim, LEFT, 3);
    expect(sim.view.gufi.dead).toBe(false);
    run(sim, NO_INPUT, 4);
    expect(sim.view.gufi.dead || sim.view.respawns > 0).toBe(true);
  });
  it("only on its own floor", () => {
    const sim = createSim({ ...level, solids: [{ x: -50, y: 4, w: 200, h: 1, kind: "ground" }] });
    Object.assign(sim.view.gufi, { x: 9.5, y: 5 });
    run(sim, NO_INPUT, 0.2);
    expect(sim.view.dark).toBeNull();
  });
  it("a checkpoint taken on the way left sends him left again", () => {
    const sim = createSim({ ...level, chases: [] });
    Object.assign(sim.view.gufi, { x: 9.2 });
    run(sim, NO_INPUT, 0.1);
    expect(sim.checkpoint).toBe(0);
    run(sim, LEFT, 0.4);
    expect(sim.checkpoint).toBe(1);
    respawn(sim);
    expect(sim.view.gufi).toMatchObject({ x: 9, facing: -1 });
  });
});

describe("two boxes together", () => {
  const level = flat({
    boxes: [{ id: "a", x: 3, y: 0, w: 1.2, h: 1.2 }, { id: "b", x: 4.2, y: 0, w: 1.2, h: 1.2 }, { id: "c", x: 7, y: 0, w: 1.2, h: 1.2 }],
    solids: [{ x: -50, y: -6, w: 200, h: 6, kind: "ground" }, { x: 14, y: 0, w: 2, h: 5, kind: "wall" }],
  });
  it("go on together, pick up a third one and stop, side by side, at a wall", () => {
    const sim = createSim(level);
    run(sim, RIGHT, 20);
    const [a, b, c] = sim.boxes.map((box) => box.x);
    expect(c).toBeCloseTo(12.8, 3);
    expect(b).toBeCloseTo(11.6, 3);
    expect(a).toBeCloseTo(10.4, 3);
  });
  it("are much harder to push than one", () => {
    const pace = (boxes: typeof level.boxes) => {
      const sim = createSim({ ...level, boxes });
      Object.assign(sim.view.gufi, { x: level.boxes[0].x - 0.5 });
      run(sim, RIGHT, 1);
      expect(sim.view.gufi.load).toBe(boxes.length);
      return sim.boxes[0].x - level.boxes[0].x;
    };
    expect(pace(level.boxes.slice(0, 2))).toBeLessThan(pace(level.boxes.slice(0, 1)) * 0.5);
  });
  it("can be pushed back the other way as well", () => {
    const sim = createSim(level);
    Object.assign(sim.view.gufi, { x: 6 });
    run(sim, { ...NO_INPUT, left: true }, 2);
    expect(sim.boxes[1].x).toBeLessThan(3.5);
    expect(sim.boxes[0].x).toBeCloseTo(sim.boxes[1].x - 1.2, 3);
  });
  it("are back in their places at the last checkpoint", () => {
    const sim = createSim(level);
    run(sim, RIGHT, 6);
    respawn(sim);
    expect(sim.boxes.map((box) => box.x)).toEqual([3, 4.2, 7]);
  });
});

describe("a roller waits for him", () => {
  const roller = { id: "r", y: 0, r: 0.45, fromX: 10, toX: 40, speed: 9, every: 4, trip: 20 };
  const level = flat({ rollers: [roller], start: { x: 5, y: 0 } });
  const go = (sim: Sim, x: number) => { while (sim.view.gufi.x < x) step(sim, RIGHT); };
  it("stays in its pipe until he is far enough into its way, and then comes from behind", () => {
    const sim = createSim(level);
    run(sim, NO_INPUT, 6);
    expect(sim.view.rollers[0].active).toBe(false);
    go(sim, 19.8);
    expect(sim.view.rollers[0].active).toBe(false);
    go(sim, 20.4);
    expect(sim.view.rollers[0]).toMatchObject({ active: true });
    expect(sim.view.rollers[0].x).toBeLessThan(12);
  });
  it("is quiet again after he is caught and goes back", () => {
    const sim = createSim(level);
    go(sim, 20.4);
    run(sim, NO_INPUT, 1.6);
    expect(sim.view.gufi.dead).toBe(true);
    run(sim, NO_INPUT, 3);
    expect(sim.view.respawns).toBe(1);
    expect(sim.view.rollers[0].active).toBe(false);
  });
});

it("a door that sinks leaves the floor over it free, and the ground whole", () => {
  const door = { id: "d", x: 8, y: 0, w: 0.5, h: 3, opensNear: 3, sinks: true };
  const sim = createSim(flat({ doors: [door], solids: [{ x: -50, y: -6, w: 200, h: 6, kind: "ground" }, { x: 5, y: 3, w: 10, h: 0.3, kind: "ledge" }] }));
  run(sim, RIGHT, 6);
  expect(sim.view.doors[0].open).toBe(1);
  expect(sim.view.gufi.x).toBeGreaterThan(9);
  Object.assign(sim.view.gufi, { x: 6, y: 3.3, vx: 0, vy: 0, grounded: true });
  run(sim, RIGHT, 1.2);
  expect(sim.view.gufi).toMatchObject({ y: 3.3 });
  expect(sim.view.gufi.x).toBeGreaterThan(9);
});

describe("a key that comes back up by itself", () => {
  const fan = { id: "f", x: 6, y: 0, w: 2, h: 3, plate: "p" };
  const level = flat({ plates: [{ id: "p", x: 1, y: 0, w: 1.4, door: "d", holds: 2 }], doors: [{ id: "d", x: 12, y: 0, w: 0.5, h: 3 }], fans: [fan], boxes: [{ id: "b", x: 6.4, y: 0, w: 1.2, h: 1.2 }] });
  const pressed = () => {
    const sim = createSim(level);
    Object.assign(sim.view.gufi, { x: 1.7 });
    run(sim, NO_INPUT, 0.2);
    Object.assign(sim.view.gufi, { x: -3 });
    return sim;
  };
  it("keeps its door open and its wind blowing until the time is up", () => {
    const sim = pressed();
    expect(sim.view.plates[0]).toMatchObject({ down: true, left: 1 });
    run(sim, NO_INPUT, 1);
    expect(sim.view.plates[0].left).toBeCloseTo(0.5, 1);
    expect(sim.view.doors[0].open).toBe(1);
    expect(sim.view.fans[0].active).toBe(true);
    run(sim, NO_INPUT, 2);
    expect(sim.view.plates[0]).toMatchObject({ down: false, left: 0 });
    expect(sim.view.doors[0].open).toBe(0);
    expect(sim.view.fans[0].active).toBe(false);
  });
  it("its wind takes a box to the top and keeps it there, with whoever is on it, and lets it fall", () => {
    const sim = pressed();
    Object.assign(sim.view.gufi, { x: 7, y: 1.2, vy: 0 });
    run(sim, NO_INPUT, 1.7);
    expect(sim.boxes[0].y).toBeCloseTo(3, 2);
    expect(sim.view.gufi.y).toBeCloseTo(4.2, 1);
    run(sim, NO_INPUT, 2);
    expect(sim.boxes[0].y).toBe(0);
    expect(sim.view.gufi.y).toBeCloseTo(1.2, 1);
  });
  it("a box on its way up catches him as he comes down on it, from any height", () => {
    for (let y = 1.5; y < 5; y += 0.07) {
      const sim = pressed();
      Object.assign(sim.view.gufi, { x: 7, y, vy: -6, grounded: false });
      for (let i = 0; i < 90; i++) {
        step(sim, NO_INPUT);
        expect(sim.view.gufi.y, `from ${y.toFixed(2)}, step ${i}`).toBeGreaterThan(sim.boxes[0].y + 1.2 - 0.001);
      }
      expect(sim.view.gufi.grounded).toBe(true);
    }
  });
  it("a box that falls on him is the end of him, and goes on down to the floor", () => {
    const sim = createSim(flat({ boxes: [{ id: "b", x: -0.6, y: 3, w: 1.2, h: 1.2 }] }));
    run(sim, NO_INPUT, 1);
    expect(sim.view.gufi).toMatchObject({ dead: true, fate: "box" });
    expect(sim.boxes[0].y).toBe(0);
  });
  it("one that only comes to rest on his head, or brushes him, is not", () => {
    for (const box of [{ x: -0.6, y: 0.95 }, { x: 0.25, y: 3 }]) {
      const sim = createSim(flat({ boxes: [{ id: "b", w: 1.2, h: 1.2, ...box }] }));
      run(sim, NO_INPUT, 1);
      expect(sim.view.gufi.dead).toBe(false);
    }
  });
  it("takes up a box that is mostly in the wind, and draws it all in; less of it stays where it is", () => {
    for (const [x, goes] of [[5.65, true], [7.1, true], [5.5, false]] as const) {
      const sim = createSim({ ...level, boxes: [{ id: "b", x, y: 0, w: 1.2, h: 1.2 }], fans: [{ ...fan, plate: undefined }] });
      run(sim, NO_INPUT, 3);
      expect(sim.boxes[0].y, `from ${x}`).toBeCloseTo(goes ? 3 : 0, 2);
      if (goes) expect(sim.boxes[0].x >= 6 - 1e-6 && sim.boxes[0].x + 1.2 <= 8 + 1e-6).toBe(true);
    }
  });
});

it("whoever stands on a box on a lift goes up and down with it, on top", () => {
  const sim = createSim(flat({ lifts: [{ id: "l", x: -2, y: 0, w: 4, h: 0.3, toX: -2, toY: 5, seconds: 2, rest: 0.5 }], boxes: [{ id: "b", x: -0.6, y: 0.3, w: 1.2, h: 1.2 }], start: { x: 0, y: 1.5 } }));
  let high = 0;
  for (let i = 0; i < 600; i++) {
    step(sim, NO_INPUT);
    expect(sim.view.gufi.y - sim.boxes[0].y, `step ${i}`).toBeCloseTo(1.2, 5);
    high = Math.max(high, sim.view.gufi.y);
  }
  expect(high).toBeCloseTo(6.5, 1);
});

describe("what gives way", () => {
  const card = { id: "c", x: -1, y: 1, w: 2, h: 0.3 };
  it("a card over his head breaks with one jump, and he goes through it", () => {
    const sim = createSim(flat({ crumbles: [card] }));
    let high = 0;
    for (let i = 0; i < 40; i++) {
      step(sim, { ...NO_INPUT, jump: true });
      high = Math.max(high, sim.view.gufi.y);
    }
    expect(high).toBeGreaterThan(1.05);
    expect(sim.view.crumbles[0]).toMatchObject({ broken: true, butted: true });
    run(sim, NO_INPUT, 4);
    expect(sim.view.crumbles[0]).toMatchObject({ broken: false, butted: false, y: 1 });
  });
  it("brittle glass does not hold him, not even for a jump pressed as he lands, and never comes back", () => {
    const sim = createSim(flat({ crumbles: [{ ...card, look: "glass", brittle: true }], start: { x: 0, y: 3 } }));
    sim.view.gufi.grounded = false;
    for (let i = 0; sim.view.gufi.y > 0.5; i++) {
      step(sim, { ...NO_INPUT, jump: i % 4 < 2 });
      expect(sim.view.gufi.vy).toBeLessThan(0.01);
    }
    expect(sim.view.crumbles[0].broken).toBe(true);
    respawn(sim);
    run(sim, NO_INPUT, 5);
    expect(sim.view.crumbles[0].broken).toBe(true);
  });
});
