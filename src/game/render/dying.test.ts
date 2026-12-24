import { describe, expect, it } from "vitest";
import { createSim, snapshot } from "../core/sim";
import { DEAD_TIME } from "../core/tuning";
import { JOURNEY } from "../levels/journey";
import { causeOf, dying } from "./dying";

const view = snapshot(createSim(JOURNEY));
const at = (x: number, y: number) => ({ ...view, gufi: { ...view.gufi, x, y, dead: true } });

describe("how he goes", () => {
  it("tells the current from a fall and from the dark", () => {
    const i = JOURNEY.hazards.findIndex((h) => h.kind === "sparks");
    const h = JOURNEY.hazards[i];
    const on = { hazards: view.hazards.map((s, n) => ({ ...s, active: n === i })) };
    expect(causeOf(JOURNEY, { ...at(h.x + h.w / 2, h.y), ...on })).toBe("shock");
    expect(causeOf(JOURNEY, { ...at(h.x + h.w / 2, h.y - 9), ...on })).toBe("fall");
    expect(causeOf(JOURNEY, { ...at(h.x + 9, h.y), hazards: [], dark: { x: h.x + 9, dir: 1 } })).toBe("dark");
  });

  it("is crushed by the roller where it is drawn, and not by one still waiting", () => {
    const x = 300, y = 0;
    const r = JOURNEY.rollers[0];
    const there = (active: boolean) => ({ ...at(x, y), hazards: [], rollers: JOURNEY.rollers.map(({ id }, i) => ({ id, x: x + r.r, y: y + r.r, active: active && i === 0 })) });
    expect(causeOf(JOURNEY, there(true))).toBe("crush");
    expect(causeOf(JOURNEY, there(false))).toBe("fall");
  });

  it("falls out of the picture before the black is shut, and the black is shut before he is put back", () => {
    expect(dying("fall", 0.75, 12, 1, false).y).toBeLessThan(-14);
    for (const cause of ["fall", "shock", "crush", "dark"] as const) {
      expect(dying(cause, 0, 8, 1, false)).toMatchObject({ shut: 0 });
      expect(dying(cause, DEAD_TIME, 8, 1, false).shut).toBe(1);
    }
  });

  it("only goes black with reduced motion", () => {
    expect(dying("shock", 0.3, 8, 1, true)).toMatchObject({ x: 0, y: 0, tall: 1, bristle: 0, charge: 0 });
  });
});
