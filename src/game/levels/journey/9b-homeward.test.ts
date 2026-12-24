// @vitest-environment node
import { expect, it } from "vitest";
import { JOURNEY } from "../journey";
import { homeward } from "./9b-homeward";
import { checkAct } from "./check-act";

checkAct("homeward");

it("leads him with lights closer and closer together, each by an empty bowl, and with nothing to fear", () => {
  const from = JOURNEY.sections.find((s) => s.id === "homeward")!;
  const here = (kind: string) => JOURNEY.extras!.filter((e) => e.kind === kind && e.x >= from.fromX && e.x < from.toX).map((e) => e.x);
  const lamps = here("lamp");
  const gaps = lamps.slice(1).map((x, i) => x - lamps[i]);
  expect(lamps.length).toBeGreaterThanOrEqual(5);
  gaps.slice(1).forEach((g, i) => expect(g).toBeLessThan(gaps[i]));
  expect(here("bowl").length).toBeGreaterThanOrEqual(4);
  expect([homeward.hazards, homeward.chases, homeward.rollers]).toEqual([undefined, undefined, undefined]);
});
