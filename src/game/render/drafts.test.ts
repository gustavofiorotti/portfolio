import { describe, expect, it } from "vitest";
import { HELP_TIME } from "../core/tuning";
import { JOURNEY } from "../levels/journey";
import { route } from "./cable";
import { act, pressed } from "./drafts";

const at = { x: 100, y: 0 };

describe("the drafts", () => {
  it("those who run away end up out of sight", () => {
    for (const kind of ["draft-flee", "draft-cross", "draft-run"] as const) {
      expect(act(kind, at, 0, 0.4, null, 95).seen).toBe(true);
      expect(act(kind, at, 0, 8, null, 95).seen).toBe(false);
    }
  });

  it("the one who peeks ducks when he comes near", () => {
    expect(act("draft-peek", at, 0, 3, null, 94).seen).toBe(true);
    expect(act("draft-peek", at, 0, 4, 0.5, 98).seen).toBe(false);
  });

  it("the one who helps presses the button before the door opens, and stays on it until he is through", () => {
    // beside it first, then on top, and only then it sinks
    expect(act("draft-help", at, 0, 0.75, null, 97).x).toBeGreaterThan(at.x + 1);
    expect(pressed(1.39)).toBe(0);
    expect(pressed(HELP_TIME)).toBe(1);
    const later = act("draft-help", at, 0, 30, null, 97);
    expect(later).toMatchObject({ x: at.x, z: -3.3, seen: true });
    expect(later.y).toBeGreaterThan(0);
    expect(act("draft-help", at, 0, 32, 2, 101).seen).toBe(false);
  });

  it("those who run are already standing there before anything comes", () => {
    for (let n = 0; n < 3; n++) expect(act("draft-run", at, n, 0, null, 90)).toMatchObject({ seen: true, hop: 0, mood: "calm", y: 0 });
  });

  it("those who come to dinner go through nothing: not the wire, the cushion, the bags or each other", () => {
    const { bobby } = JOURNEY;
    const wire = route(JOURNEY).filter((p) => Math.abs(p.x - bobby.x) < 14);
    const radius = [0.28, 0.58, 0.65];
    for (let t = 0; t < 12; t += 0.05) {
      const all = radius.map((r, n) => ({ r, n, ...act("draft-home", bobby, n, t, null, bobby.x - 1.25) })).filter((g) => g.seen);
      for (const g of all) {
        const who = `${g.n} at ${t.toFixed(2)}`;
        for (const p of wire) expect(Math.hypot(p.x - g.x, p.y - (g.y + g.hop + g.r), p.z - g.z), `wire, ${who}`).toBeGreaterThan(g.r);
        expect(bobby.x - 1.05 - g.x, `cushion, ${who}`).toBeGreaterThan(g.r);
        expect(g.z + 3.2, `bags, ${who}`).toBeGreaterThan(g.r);
        for (const o of all) if (o.n > g.n) expect(Math.hypot(o.x - g.x, o.z - g.z), `${o.n} and ${who}`).toBeGreaterThan((g.r + o.r) * 0.95);
      }
    }
    // and they come in from out of sight
    expect(act("draft-home", bobby, 0, 0.45, null, 0).x).toBeLessThan(bobby.x - 9);
  });
});
