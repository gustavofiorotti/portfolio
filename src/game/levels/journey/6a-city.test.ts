// @vitest-environment node
import { expect, it } from "vitest";
import { city } from "./6a-city";
import { checkAct } from "./check-act";

checkAct("city");

it("has empty weeks to fall in, and nothing else to fear", () => {
  expect([city.hazards, city.chases, city.rollers]).toEqual([undefined, undefined, undefined]);
  const roofs = [...city.solids].sort((a, b) => a.x - b.x);
  expect(roofs.slice(1).filter((s, i) => s.x - (roofs[i].x + roofs[i].w) > 1).length).toBeGreaterThanOrEqual(6);
});
