import { describe, expect, it } from "vitest";
import { STEP } from "../core/tuning";
import { JOURNEY } from "./journey";
import { Pilot } from "./journey/pilot";
import { ROUTES, SECRETS } from "./journey/routes";

const played = JOURNEY.sections.filter((s) => ROUTES[s.id]);
const checkpointAt = (id: string) => JOURNEY.checkpoints.findIndex((c) => c.id === id);
const sectionAt = (x: number) => JOURNEY.sections.find((s) => x >= s.fromX && x < s.toX)!;
const first = (id: string) => {
  const s = JOURNEY.sections.find((o) => o.id === id)!;
  return JOURNEY.checkpoints.findIndex((c) => c.x >= s.fromX);
};

/** A pilot at the start of a stretch, its orders measured from there. */
const pilotOf = (id: string, checkpoint = first(id)) => {
  const p = new Pilot(JOURNEY, checkpoint);
  p.origin = sectionAt(JOURNEY.checkpoints[checkpoint].x).fromX;
  return p;
};
const survives = (id: string, slip: Pilot["slip"]) => {
  const p = pilotOf(id);
  p.slip = slip;
  try {
    ROUTES[id](p);
    return true;
  } catch {
    return false;
  }
};

describe("the way", () => {
  it.each(played.map((s) => s.id))("%s can be played", (id) => {
    ROUTES[id](pilotOf(id));
  });

  it("goes from stretch to stretch without dying", () => {
    const p = new Pilot(JOURNEY);
    for (const s of played) {
      p.origin = s.fromX;
      ROUTES[s.id](p);
    }
    expect(p.sim.view.respawns).toBe(0);
  });

  it.each(played.map((s) => s.id))("every jump of %s forgives being pressed late", (id) => {
    const p = pilotOf(id);
    ROUTES[id](p);
    for (let at = 0; at < p.jumps; at++) {
      expect(survives(id, { at, seconds: 2 * STEP }), `jump #${at + 1}`).toBe(true);
    }
  });

  it.each(Object.keys(SECRETS))("token %s is there for who looks", (token) => {
    const p = pilotOf("", checkpointAt(SECRETS[token].from));
    SECRETS[token].play(p);
    p.has(token);
  });

  it("no token is taken by just following the way", () => {
    const p = new Pilot(JOURNEY);
    for (const s of played) {
      p.origin = s.fromX;
      ROUTES[s.id](p);
    }
    expect(p.sim.view.tokens.filter((t) => t.taken).map((t) => t.id)).toEqual([]);
  });

  it("every checkpoint is safe to stand on", () => {
    JOURNEY.checkpoints.forEach((c, i) => {
      const p = new Pilot(JOURNEY, i);
      p.wait(6);
      expect([p.x, p.y], c.id).toEqual([c.x, c.y]);
    });
  });
});
