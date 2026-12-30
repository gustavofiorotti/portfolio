// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { NO_INPUT, respawn, step, type Sim } from "../../core/sim";
import type { LevelData } from "../../core/types";
import { JOURNEY } from "../journey";
import { ACTS } from "./acts";
import { Pilot } from "./pilot";
import { join, originsOf } from "./stretch";

vi.setConfig({ testTimeout: 60_000 });

const alone = (id: string, over: Partial<LevelData> = {}): LevelData => {
  const act = ACTS.find((a) => a.section.id === id)!;
  const [first] = act.checkpoints!;
  return { ...join([act], { start: { x: first.x, y: first.y }, bobby: { x: 1e6, y: 0 } }, originsOf(ACTS)[ACTS.indexOf(act)].y), ...over };
};
const at = (level: LevelData, checkpoint: string) => new Pilot(level, level.checkpoints.findIndex((c) => c.id === checkpoint));

/** Someone who insists: keeps going right, jumping again and again at changing moments. */
const insist = (sim: Sim, seconds: number) => {
  let far = -Infinity;
  for (let i = 0; i < seconds * 60; i++) {
    const beat = 41 + (Math.floor(i / 300) % 7) * 3;
    step(sim, { ...NO_INPUT, right: true, jump: i % beat < 26 });
    far = Math.max(far, sim.view.gufi.x);
  }
  return far;
};

describe("what needs a box cannot be passed without it", () => {
  it.each([
    ["under-page", "past-low-roof", 103.6], // its zero is 20 m in
    ["card-depot", "depot", 17],
    ["card-depot", "shelf-box", 45],
    ["card-depot", "pair", 71.5],
    ["card-depot", "weight", 97],
    ["fuse-room", "stone", 52.5],
    ["fuse-room", "companion", 80],
    ["circuits", "box-circuit", 84],
    ["descent", "descent-box", 46], // the wall over the door: back over the cards he can reach it
    ["glass", "glass-box", 68],
    ["quiet", "quiet", 53],
  ])("%s, from %s: stops before %s", (act, checkpoint, wall) => {
    const p = at(alone(act, { boxes: [] }), checkpoint);
    // the hollow foot of the wall in the fuse room lets him in, not through
    expect(insist(p.sim, 40)).toBeLessThan(checkpoint === "companion" ? 82 : wall);
  });
});

describe("nor what needs the page's own things, without them", () => {
  it.each([
    ["glass", "glass", 16, { docks: [] }],
    ["glass", "glass-over", 39, { docks: [] }],
    ["glass", "glass-out", 110.2, { docks: [] }],
    ["menu", "menu-first", 14, { morphs: [] }],
    ["icons", "plus", 14.8, { morphs: [] }],
    ["icons", "menu-shuts", 27, { morphs: [] }],
    ["neon", "neon", 29.8, { tubes: [] }],
    ["neon", "neon-arrow", 56, { tubes: [] }],
  ])("%s, from %s: stops before %s", (act, checkpoint, wall, over) => {
    expect(insist(at(alone(act, over), checkpoint).sim, 30)).toBeLessThan(wall);
  });
});

describe("a box pushed the wrong way can always be brought back", () => {
  it.each([
    ["under-page", "past-low-roof", "box-first"],
    ["card-depot", "depot", "box-step"],
    ["card-depot", "pair", "box-crosser"],
    ["card-depot", "weight", "box-weight"],
    ["fuse-room", "stone", "box-stone"],
    ["fuse-room", "companion", "box-companion"],
    ["glass", "glass-box", "box-glass"],
    ["hoist", "hoist", "box-hoist"],
    ["quiet", "quiet", "box-last"],
  ])("%s, from %s: %s", (act, checkpoint, id) => {
    // in the whole way, not in its act alone: it can leave it by the left, and what is there may hold it for good
    const i = ACTS.findIndex((a) => a.section.id === act);
    const p = Object.assign(at(JOURNEY, checkpoint), { origin: originsOf(ACTS)[i].x, base: originsOf(ACTS)[i].y });
    const box = () => ({ ...p.sim.boxes.find((b) => b.id === id)!, x: p.sim.boxes.find((b) => b.id === id)!.x - p.origin });
    const home = box().x;
    // over the box, and left for as long as it goes (or until it is gone and back, or he is)
    p.jump(home - 0.45, home + 0.6).run(home + 1.7);
    let last = box().x;
    let height = box().y;
    let still = 0;
    for (let i = 0; i < 60 * 60 && still < 120; i++) {
      step(p.sim, { ...NO_INPUT, left: true });
      if (p.sim.view.respawns > 0) break;
      if (p.sim.view.gufi.dead) continue; // on his way back to the checkpoint
      still = Math.abs(box().x - last) + Math.abs(box().y - height) < 1e-6 ? still + 1 : 0;
      if (box().x > last + 0.5) break;
      last = box().x;
      height = box().y;
    }
    if (p.sim.view.respawns > 0 || box().x > last + 0.5) {
      expect(box().x).toBeCloseTo(home);
      return;
    }
    // held by something on its left: he climbs over it and pushes it out
    const stuck = box().x;
    p.jump(p.x, stuck - 0.3).until(() => p.x < stuck - 0.35 || p.sim.view.gufi.vx === 0, { left: true });
    p.push(id, stuck + 2);
    expect(box().x).toBeGreaterThan(stuck + 1.9);
  });
});

it("a box stuck against the end of the glass hall is soon back in its place, but never from under him", () => {
  const p = at(JOURNEY, "hoist");
  const o = originsOf(ACTS)[ACTS.findIndex((a) => a.section.id === "hoist")];
  Object.assign(p, { origin: o.x, base: o.y });
  const box = () => p.sim.boxes.find((b) => b.id === "box-hoist")!.x - o.x;
  const home = box();
  p.jump(6.6, 8).run(9.4).until(() => box() < -3.7, { left: true }).wait(0.1);
  p.jump(p.x, box() + 0.6).wait(3);
  expect(box()).toBeLessThan(-3.7);
  p.run(box() + 3).wait(1.5);
  expect(box()).toBeCloseTo(home);
  expect(p.sim.view.respawns).toBe(0);
  // and it still does what it is there for
  p.push("box-hoist", 10.4);
});

it("the box dropped from the shelf leaves room behind it, even pushed back under the shelf", () => {
  const p = at(alone("card-depot"), "shelf-box");
  const box = () => p.sim.boxes.find((b) => b.id === "box-shelf")!;
  p.jump(29.9, 31.2).jump(31.9, 33).jump(33.4, 35).push("box-shelf", 40).run(42.1).until(() => p.y === 0);
  p.push("box-shelf", 36);
  expect(box().y).toBe(0);
  p.jump(p.x, 36.4).stand(35.4).push("box-shelf", 43.8);
});

it("whoever goes down without the box from the shelf is offered the way back, and only then", () => {
  const p = at(alone("card-depot"), "shelf-box");
  const over = () => p.jump(29.9, 31.2).jump(31.9, 33).jump(33.4, 35).jump(35.9, 38.6).run(42).until(() => p.y === 0);
  over().wait(6);
  expect(p.sim.view.stranded).toBe(false);
  p.wait(1.5);
  expect(p.sim.view.stranded).toBe(true);
  // looking for a way out does not take it away, and there is none, not even back
  p.jump(36.6, 35.7).jump(35.7, 34.6);
  for (let i = 0; i < 600; i++) p.tick({ left: true, jump: i % 50 < 26 });
  expect(p.x).toBeGreaterThan(34);
  expect(p.sim.view.stranded).toBe(true);
  respawn(p.sim);
  expect(p.sim.view.stranded).toBe(false);
  p.jump(29.9, 31.2).jump(31.9, 33).jump(33.4, 35).push("box-shelf", 40).run(42.1).until(() => p.y === 0).wait(9);
  expect(p.sim.view.stranded).toBe(false);
});

/** The same, measured from the act's own floor. */
const inside = (id: string, checkpoint: string) => {
  const act = ACTS.find((a) => a.section.id === id)!;
  return Object.assign(at(alone(id), checkpoint), { base: originsOf(ACTS)[ACTS.indexOf(act)].y });
};

it("the box of the well, pushed back against its lip, can still be taken to the left", () => {
  const p = inside("well", "well-box");
  p.jump(20.4, 18.8).jump(p.x, 16.8).run(15.4).stand(15.2).push("box-left", 18.18);
  p.jump(p.x, 18.8).run(20).stand(20.5).jump(20.4, 19.9, 0.1).push("box-left", 12.02);
});

it("the box that comes down keeps room behind it, even pushed back to the end", () => {
  const p = inside("descent", "descent-box");
  p.push("box-descent", 4.8).run(5).stand(3.1).push("box-descent", 12).jump(p.x, 12.6).run(15).push("box-descent", 3.82);
  p.jump(p.x, 4.4).wind("fan-descent").until(() => !p.blows("fan-descent")).stand(3.2).push("box-descent", 26);
});

it("the two boxes of the depot, pushed together by mistake, still open the way", () => {
  const p = at(alone("card-depot"), "pair");
  const box = (id: string) => p.sim.boxes.find((b) => b.id === id)!;
  // straight into the first one, which runs into the second: whoever does not think
  p.until(() => box("box-filler").y < -0.1, { right: true });
  expect(box("box-filler").y).toBeLessThan(0);
  p.push("box-crosser", 70.3).jump(p.x, 70.9).climb(73).run(76);
  expect(p.sim.view.respawns).toBe(0);
});

describe("the climb of the porcelain switch", () => {
  const cards = (p: Pilot) => p.sim.view.phantoms.filter((c) => c.id.startsWith("ph-climb")).map((c) => c.solid);
  const FIRST = [true, false, true, false];
  it("on the floor with the first card gone, the button under the switch brings it back", () => {
    for (const x of [99.4, 100.35, 101.2]) {
      const p = inside("circuits", "climb");
      p.stand(x);
      p.sim.machines.circuits.add("climb");
      p.wait(0.1);
      expect(cards(p)).toEqual(FIRST.map((c) => !c));
      p.stand(100.35).bump();
      expect(cards(p)).toEqual(FIRST);
      // again changes nothing: it only knows how to bring it back
      p.bump();
      expect(cards(p)).toEqual(FIRST);
      p.run(96).jump(96.4, 98.6).jump(99.3, 102).stand(102.8).jump(101.3, 98.8).jump(99.3, 102).climb(105);
    }
  });
});

it("a lift that comes back down on him, by the key of the well, is the end of him", () => {
  const p = inside("well", "well-lift");
  // the key, and then under it instead of on it
  p.stand(8).wait(1.5).stand(3.8);
  expect(() => p.wait(9)).toThrow(/died/);
  expect(p.sim.view.gufi.fate).toBe("box");
  for (let i = 0; i < 60; i++) step(p.sim, NO_INPUT);
  expect(p.at("lift-well").y).toBeCloseTo(11.9, 1);
});
