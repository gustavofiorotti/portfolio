import { describe, expect, it } from "vitest";
import { createSim, NO_INPUT, snapshot, step, type Input } from "../core/sim";
import type { LevelData } from "../core/types";
import { JOURNEY } from "../levels/journey";
import { createListener, type GameSound } from "./events";
import { sectionAt } from "./places";

const level = (extra: Partial<LevelData> = {}): LevelData => ({
  width: 40,
  start: { x: 1, y: 0 },
  bobby: { x: 38, y: 0 },
  solids: [{ x: -2, y: -6, w: 44, h: 6, kind: "ground" }],
  hazards: [], boxes: [], crumbles: [], doors: [], plates: [], rollers: [], chases: [],
  fans: [], lifts: [], switches: [], phantoms: [], veils: [], tokens: [],
  checkpoints: [{ id: "a", x: 1, y: 0 }],
  sections: [
    { id: "1", fromX: 0, toX: 20, theme: "under-page" },
    { id: "2", fromX: 20, toX: 40, theme: "fuse-room" },
  ],
  ...extra,
});

/** Plays the real game and writes down what it sounded like. `every`: simulation steps per drawn frame. */
function listenTo(data: LevelData, seconds: number, input: (t: number) => Partial<Input>, { every = 1, dark = false } = {}) {
  const sim = createSim(data, { dark });
  const listen = createListener(data);
  const heard: (GameSound & { t: number })[] = [];
  listen(snapshot(sim));
  for (let i = 1; i <= seconds * 60; i++) {
    step(sim, { ...NO_INPUT, ...input(i / 60) });
    if (i % every === 0) for (const e of listen(snapshot(sim))) heard.push({ ...e, t: i / 60 });
  }
  return heard;
}
const of = <K extends GameSound["kind"]>(heard: GameSound[], kind: K) => heard.filter((e) => e.kind === kind) as Extract<GameSound, { kind: K }>[];

describe("what the game sounds like", () => {
  it("is silent while nothing happens", () => {
    expect(listenTo(level(), 2, () => ({}))).toEqual([]);
  });

  it("steps with the ground he covers, on the floor he is on", () => {
    const steps = of(listenTo(level(), 7, () => ({ right: true })), "step");
    expect(steps.length).toBeGreaterThan(28);
    expect(steps.length).toBeLessThan(38);
    expect(steps[0].floor).toBe("under-page");
    expect(steps.at(-1)!.floor).toBe("fuse-room");
  });

  it.each([1, 2, 4])("one jump is one jump and one landing, drawing every %i steps", (every) => {
    const heard = listenTo(level(), 2, (t) => ({ jump: t > 0.5 && t < 0.9 }), { every });
    expect(of(heard, "jump")).toHaveLength(1);
    expect(of(heard, "land")).toHaveLength(1);
    expect(of(heard, "land")[0].speed).toBeGreaterThan(5);
  });

  it("tells a card his head went through from one that gave way under him, and a door that slams from one that closes", () => {
    const card = { id: "c", x: -1, y: 1, w: 2, h: 0.3 };
    const butted = of(listenTo(level({ crumbles: [card], start: { x: 0, y: 0 } }), 1, (t) => ({ jump: t < 0.4 })), "crumbled");
    expect(butted).toMatchObject([{ up: true }]);
    const trodden = of(listenTo(level({ crumbles: [card], start: { x: 0, y: 1.3 } }), 1, () => ({})), "crumbled");
    expect(trodden).toMatchObject([{ up: false }]);
    const doors = [{ id: "d", x: 3, y: 0, w: 0.5, h: 5, shutsPast: 3.6 }];
    expect(of(listenTo(level({ doors }), 3, () => ({ right: true })), "doorStop")).toMatchObject([{ open: false, slams: true }]);
  });

  it("plays the dock icon by icon, and only while he runs", () => {
    const docks = [{ id: "d", x: 3, y: 0, n: 8, w: 1.25, rise: 1.7 }];
    const heard = of(listenTo(level({ docks }), 4, () => ({ right: true })), "icon");
    expect(heard.map((e) => e.n)).toEqual([...heard.map((e) => e.n)].sort());
    expect(heard.at(-1)!.n).toBe(7);
    expect(heard.length).toBeGreaterThan(5);
    expect(of(listenTo(level({ docks, start: { x: 6, y: 0 } }), 2, () => ({})), "icon")).toEqual([]);
  });

  it("hears a tube come and go, and an icon turn, tick, and turn back", () => {
    const tubes = [{ id: "t", x: 8, y: 1, w: 2, h: 0.3, period: 2, onFor: 1.2 }];
    expect(of(listenTo(level({ tubes }), 3.5, () => ({})), "tube").map((e) => e.on)).toEqual([false, true, false]);
    const bar = (y: number) => ({ x: 0, y, w: 2, h: 0.3 });
    const morphs = [{ id: "m", look: "menu" as const, by: "head" as const, holds: 3, parts: [{ off: null, on: bar(4) }, { off: bar(2), on: bar(2.4) }, { off: null, on: bar(5) }] }];
    const heard = listenTo(level({ morphs }), 5, (t) => ({ jump: t < 0.4 }));
    expect(of(heard, "turn").map((e) => e.on)).toEqual([true, false]);
    expect(of(heard, "tick").length).toBeGreaterThan(5);
  });

  it("hears the one who helps jump on the button, once, before the door is all the way up", () => {
    const doors = [{ id: "d", x: 8, y: 0, w: 0.5, h: 3, opensNear: 3 }];
    const extras = [{ id: "e", kind: "draft-help" as const, x: 10, y: 0 }];
    const heard = listenTo(level({ doors, extras, start: { x: 6.5, y: 0 } }), 4, () => ({}));
    expect(of(heard, "helped")).toMatchObject([{ x: 10, y: 0 }]);
    expect(heard.find((e) => e.kind === "helped")!.t).toBeCloseTo(1.5, 1);
    expect(heard.find((e) => e.kind === "doorStop")!.t).toBeGreaterThan(2);
  });

  it("a switch that hangs from another is heard once, not twice", () => {
    const switches = [
      { id: "low", circuit: "a", x: 0.7, y: 1.9, w: 0.6, h: 0.45, look: "under" as const, sets: true },
      { id: "high", circuit: "a", x: 0.85, y: 2.65, w: 0.3, h: 4 },
    ];
    expect(of(listenTo(level({ switches }), 1, (t) => ({ jump: t < 0.4 })), "switch")).toMatchObject([{ on: true }]);
  });

  it("hears the shortest tap", () => {
    expect(of(listenTo(level(), 2, (t) => ({ jump: t > 0.5 && t < 0.52 })), "jump")).toHaveLength(1);
  });

  it.each(JOURNEY.plates.map((p) => [p.id, p] as const))("hears the key %s give way under him, and come back up", (_, p) => {
    const sim = createSim(JOURNEY);
    const listen = createListener(JOURNEY);
    const heard: GameSound[] = [];
    const go = (x: number, seconds: number) => {
      Object.assign(sim.view.gufi, { x, y: p.y, vx: 0, vy: 0 });
      for (let i = 0; i < seconds * 60; i++) {
        step(sim, NO_INPUT);
        heard.push(...listen(snapshot(sim)));
      }
    };
    go(p.x - 3, 0.1);
    go(p.x + p.w / 2, 0.3);
    go(p.x - 3, (p.holds ?? 0) + 0.3);
    // beside it there may be another key
    expect(of(heard, "plate").filter((e) => e.x === p.x + p.w / 2).map((e) => e.down)).toEqual([true, false]);
  });

  it("counts the tokens, so each one plays the next note", () => {
    const tokens = [3, 6, 9].map((x) => ({ id: `t${x}`, x, y: 0.5 }));
    const heard = of(listenTo(level({ tokens }), 4, () => ({ right: true })), "token");
    expect(heard.map((e) => e.count)).toEqual([1, 2, 3]);
  });

  it("a crate that falls lands once; pushing it makes small steps", () => {
    const heard = listenTo(level({ boxes: [{ id: "b", x: 4, y: 3, w: 1.2, h: 1.2 }] }), 5, (t) => ({ right: t > 1 }));
    expect(of(heard, "boxLand")).toHaveLength(1);
    expect(of(heard, "step").some((e) => e.push)).toBe(true);
  });

  it("warns before the sparks come on", () => {
    const hazards = [{ id: "s", kind: "sparks" as const, x: 8, y: 3, w: 0.9, h: 0.5, period: 2.4, onFor: 1.2 }];
    const heard = listenTo(level({ hazards }), 5, () => ({}));
    const zap = heard.find((e) => e.kind === "zap")!;
    const charge = heard.find((e) => e.kind === "charge")!;
    expect(zap.t - charge.t).toBeCloseTo(0.5, 1);
  });

  it("caught once, back once, and coming back makes no steps or landings", () => {
    const hazards = [{ id: "s", kind: "sparks" as const, x: 5, y: 0, w: 0.9, h: 0.5 }];
    const heard = listenTo(level({ hazards }), 4, (t) => ({ right: t < 1.5 }));
    expect(of(heard, "caught")).toHaveLength(1);
    expect(of(heard, "back")).toHaveLength(1);
    const back = heard.findIndex((e) => e.kind === "back");
    expect(heard.slice(back + 1)).toEqual([]);
  });

  it("the light coming up is heard once", () => {
    expect(of(listenTo(level(), 3, (t) => ({ jump: t > 0.5 && t < 0.6 }), { dark: true }), "light")).toHaveLength(1);
  });

  it("Bobby eats, then is happy", () => {
    const heard = listenTo(level({ start: { x: 34, y: 0 }, tokens: [{ id: "t", x: 35, y: 0.5 }] }), 7, () => ({ right: true }));
    expect(heard.map((e) => e.kind).filter((k) => k === "eating" || k === "happy")).toEqual(["eating", "happy"]);
  });

  it("greets each new stretch once, even going back and forth", () => {
    const heard = listenTo(level({ start: { x: 17, y: 0 } }), 8, (t) => ({ right: t < 2 || t > 4, left: t >= 2 && t <= 4 }));
    expect(of(heard, "arrive").map((e) => e.place)).toEqual([1]);
  });

  it("hears the dark coming from the right when the way turns back", () => {
    const chases = [{ id: "c", triggerX: 25, startX: 34, endX: 12, speed: 4 }];
    const heard = listenTo(level({ start: { x: 27, y: 0 }, bobby: { x: -30, y: 0 }, chases }), 7, () => ({ left: true }));
    expect(of(heard, "darkWakes")).toEqual([expect.objectContaining({ dir: -1 })]);
    const lamps = of(heard, "lamp").map((e) => e.x);
    expect(lamps.length).toBeGreaterThan(3);
    expect(lamps).toEqual([...lamps].sort((a, b) => b - a));
    expect(of(heard, "darkGone")).toHaveLength(1);
  });

  it("knows the place anywhere: past the ends, and on the right floor", () => {
    expect(sectionAt(level(), -5, 0)?.id).toBe("1");
    expect(sectionAt(level(), 999, 0)?.id).toBe("2");
    const upstairs = level({
      sections: [
        { id: "down", fromX: 0, toX: 40, toY: 6, theme: "under-page" },
        { id: "up", fromX: 0, toX: 40, fromY: 6, theme: "fuse-room" },
      ],
    });
    expect(sectionAt(upstairs, 10, 1)?.id).toBe("down");
    expect(sectionAt(upstairs, 10, 9)?.id).toBe("up");
  });
});
