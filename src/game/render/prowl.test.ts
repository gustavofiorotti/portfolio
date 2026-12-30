import { expect, it } from "vitest";
import { beside, glints, prowl, PROWL_ARRIVAL, SPARK_IN, SPITS } from "./prowl";

const from = { x: 60, y: 32, size: 30 };
const to = { x: 420, y: 520, size: 92 };

it.each([["the switch, on the right", { x: 1380, y: 400 }], ["the bulb, on a phone", { x: 40, y: 500 }]])("goes from the logo to %s and down into the game in one movement", (_, light) => {
  expect(prowl(from, to, light, 0, 844)).toMatchObject({ ...from, logo: 1, turn: 0, lids: 1 });
  let last = prowl(from, to, light, 0, 844), nearest = Infinity;
  for (let s = 0; s <= PROWL_ARRIVAL; s += 1 / 60) {
    const f = prowl(from, to, light, s, 844);
    // out by the bottom and in by the top: nobody sees the change
    const unseen = last.y > 844 + last.size / 2;
    if (!unseen) expect(Math.hypot(f.x - last.x, f.y - last.y) / f.size, `at ${s.toFixed(2)}`).toBeLessThan(0.8);
    if (!unseen) for (const k of ["logo", "turn", "look", "lean", "tall", "nod"] as const) expect(Math.abs(f[k] - last[k]), `${k} at ${s.toFixed(2)}`).toBeLessThan(0.2);
    if (s < 5.9) expect(f.size, "never shrinks back").toBe(from.size);
    nearest = Math.min(nearest, Math.hypot(f.x - light.x, f.y - light.y));
    last = f;
  }
  expect(nearest).toBeLessThan(110);
  const end = prowl(from, to, light, PROWL_ARRIVAL, 844);
  expect(end.landed).toBe(true);
  expect(end.x).toBeCloseTo(to.x, 3);
  expect(beside(from, light).x).toBeGreaterThan(0);
});

it("what Bobby broke is seen only by the light Gufi brings and by its own sparks, and goes with the page", () => {
  const light = { x: 400, y: 300 };
  const far = { x: 60, y: 32, size: 60 }, close = { x: 330, y: 300, size: 60 };
  expect(glints(light, far, 1)).toMatchObject({ near: 0, spit: 0, lit: 0, since: -1 });
  expect(glints(light, close, 2.9).lit).toBeGreaterThan(0.5);
  expect(glints(light, far, SPITS[0]).spit).toBe(1);
  expect(glints(light, close, SPARK_IN).lit).toBe(0);
});
