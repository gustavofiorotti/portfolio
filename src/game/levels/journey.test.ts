// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { JOURNEY } from "./journey";
import { ACTS } from "./journey/acts";
import { Pilot } from "./journey/pilot";
import { ROUTES } from "./journey/routes";
import { originsOf } from "./journey/stretch";

// what happens inside each act is tested next to it (journey/*.test.ts); here, that they hold together
vi.setConfig({ testTimeout: 60_000 });

describe("the whole way", () => {
  it("goes from start to Bobby without dying and without finding a token", () => {
    const p = new Pilot(JOURNEY);
    const origins = originsOf(ACTS);
    for (const [i, s] of JOURNEY.sections.entries()) {
      p.origin = origins[i].x;
      p.base = origins[i].y;
      ROUTES[s.id](p);
    }
    p.wait(1);
    expect(p.sim.endingFor).not.toBeNull();
    expect(p.sim.view.respawns).toBe(0);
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
