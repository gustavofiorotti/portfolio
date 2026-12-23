// @vitest-environment node
import { describe, expect, it } from "vitest";
import { JOURNEY } from "../journey";

const { extras = [], wire = { points: [], sparks: [] }, solids, hazards, tokens, chases, bobby, start } = JOURNEY;
const floors = [...solids];
/** Those who only pass by, far away or in the air, stand on nothing. */
const passing = new Set(["cross", "far", "hover", "rise", "flee", "run", "gather"]);
const wireAt = (x: number) => {
  const i = Math.max(1, wire.points.findIndex((p) => p.x >= x));
  const [a, b] = [wire.points[i - 1], wire.points[i]];
  return a.y + ((b.y - a.y) * (x - a.x)) / (b.x - a.x);
};

describe("the story", () => {
  it("has every scene once", () => {
    expect(new Set(extras.map((e) => e.id)).size).toBe(extras.length);
  });

  it("stands what stays on a floor, and nothing where he is busy with a danger", () => {
    for (const e of extras) {
      if (chases.some((c) => e.x > c.triggerX && e.x < c.endX)) continue; // running with him is the point
      expect(hazards.some((h) => e.x > h.x - 0.8 && e.x < h.x + h.w + 0.8 && h.y + h.h > e.y - 1 && h.y < e.y + 1), `${e.id} by a danger`).toBe(false);
      if (e.kind === "trace" && ["punch", "fur", "niche"].includes(e.act)) continue; // on a wall
      if (passing.has(e.act)) continue;
      expect(floors.some((s) => e.x >= s.x && e.x <= s.x + s.w && Math.abs(s.y + s.h - e.y) < 0.05), `${e.id} on a floor`).toBe(true);
    }
  });

  it("runs the wire from the start to Bobby, always onwards", () => {
    const { points } = wire;
    expect(points[0].x).toBe(start.x);
    expect(points.at(-1)!.x).toBe(bobby.x);
    points.slice(1).forEach((p, i) => expect(p.x).toBeGreaterThan(points[i].x));
    for (const x of wire.sparks) expect(x > points[0].x && x < bobby.x).toBe(true);
  });

  it("keeps the wire away from every token: that is the honest clue", () => {
    for (const t of tokens) {
      if (t.x < wire.points[0].x) continue;
      expect(Math.abs(wireAt(t.x) - t.y), t.id).toBeGreaterThan(1.2);
    }
  });
});
