// @vitest-environment node
import { expect, it } from "vitest";
import { well } from "./4b-well";
import { checkAct } from "./check-act";
import { Pilot } from "./pilot";
import { ROUTES } from "./routes";
import { join } from "./stretch";

checkAct("well");

it("goes right, then left and up, then right again", () => {
  const p = new Pilot(join([well], { start: { x: 3, y: 0 }, bobby: { x: 1e6, y: 0 } }));
  const floors: [number, number][] = [];
  p.watch = () => floors.push([p.x, p.y]);
  ROUTES.well(p);
  const far = Math.max(...floors.filter(([, y]) => y < 3).map(([x]) => x));
  const back = Math.min(...floors.filter(([, y]) => y > 12 && y < 17).map(([x]) => x));
  expect(far).toBeGreaterThan(45);
  expect(back).toBeLessThan(6);
  expect(p.x).toBeGreaterThan(70);
  expect(p.y).toBe(17);
});
