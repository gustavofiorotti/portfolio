// @vitest-environment node
import { expect, it } from "vitest";
import { follow, newRig } from "../../render/camera";
import { STEP } from "../../core/tuning";
import { well } from "./4b-well";
import { checkAct } from "./check-act";
import { Pilot } from "./pilot";
import { ROUTES } from "./routes";
import { join } from "./stretch";

checkAct("well");

it("never shows the token to who follows the way", () => {
  const p = new Pilot(join([well], { start: { x: 3, y: 0 }, bobby: { x: 1e6, y: 0 } }));
  const rig = newRig();
  const aspect = 16 / 9;
  p.watch = () => {
    follow(rig, p.sim.view.gufi, p.level, aspect, 1, STEP, false);
    for (const t of p.level.tokens) {
      const seen = Math.abs(t.x - rig.x) < (rig.height * aspect) / 2 + 0.4 && Math.abs(t.y - rig.y - rig.offset) < rig.height / 2 + 0.4;
      expect(seen, `${t.id} from x=${p.x.toFixed(1)} y=${p.y.toFixed(1)}`).toBe(false);
    }
  };
  ROUTES.well(p);
});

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
