// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { JOURNEY } from "./journey";
import { ACTS } from "./journey/acts";
import { follow, newRig } from "../render/camera";
import { STEP } from "../core/tuning";
import { Pilot } from "./journey/pilot";
import { ROUTES } from "./journey/routes";
import { ASPECT, shows } from "./journey/check-act";
import { originsOf } from "./journey/stretch";

// what happens inside each act is tested next to it (journey/*.test.ts); here, that they hold together
vi.setConfig({ testTimeout: 60_000 });

describe("the whole way", () => {
  const origins = originsOf(ACTS);
  const first = (i: number) => JOURNEY.checkpoints.findIndex((c) => c.id === ACTS[i].checkpoints?.[0].id);
  const play = (p: Pilot, i: number) => {
    p.origin = origins[i].x;
    p.base = origins[i].y;
    ROUTES[ACTS[i].section.id](p);
  };
  const last = ACTS.length - 2;

  // one link of the chain at a time: from where each act gives him back to where the next one does
  it.each(ACTS.slice(0, last).map((a, i) => [a.section.id, i] as const))("%s leads to the next act, without dying and without finding a token", (_, i) => {
    const p = new Pilot(JOURNEY, first(i));
    const rig = newRig();
    // not even the tokens of the acts before and after
    p.watch = () => {
      follow(rig, p.sim.view.gufi, JOURNEY, ASPECT, 1, STEP, false);
      const frame = { x: rig.x, y: rig.y + rig.offset, w: rig.height * ASPECT, h: rig.height };
      const seen = JOURNEY.tokens.find((t) => shows(frame, t.x, t.y));
      if (seen) p.fail(`shows ${seen.id}`);
    };
    play(p, i);
    p.origin = 0;
    p.run(JOURNEY.checkpoints[first(i + 1)].x + 0.2).until(() => p.sim.checkpoint === first(i + 1));
    expect(p.sim.view.tokens.filter((t) => t.taken)).toEqual([]);
  });

  it("and the last ones lead to Bobby", () => {
    const p = new Pilot(JOURNEY, first(last));
    play(p, last);
    play(p, last + 1);
    p.wait(1);
    expect(p.sim.endingFor).not.toBeNull();
    expect(p.sim.view.tokens.filter((t) => t.taken)).toEqual([]);
  });

  it("has a route for every act and no id used twice", () => {
    expect(Object.keys(ROUTES).sort()).toEqual(ACTS.map((a) => a.section.id).sort());
    const { hazards, boxes, crumbles, doors, plates, rollers, chases, fans, lifts, switches, phantoms, veils, tokens, checkpoints } = JOURNEY;
    for (const list of [hazards, boxes, crumbles, doors, plates, rollers, chases, fans, lifts, switches, phantoms, veils, tokens, checkpoints]) {
      expect(new Set(list.map((i) => i.id)).size).toBe(list.length);
    }
  });
});
