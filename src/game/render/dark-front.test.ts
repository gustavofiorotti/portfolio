import { expect, it } from "vitest";
import { blowsBetween } from "../core/siege";
import { DARK_ROUND, STEP } from "../core/tuning";
import type { Siege } from "../core/types";
import { JOURNEY } from "../levels/journey";
import { DarkFront } from "./dark-front";

it("comes in from out of the picture and is in its true place long before it could reach him", () => {
  for (const c of JOURNEY.chases) {
    const front = new DarkFront();
    front.follow({ x: c.startX, dir: 1 }, c.startX, null, STEP, false);
    // the view shows about six meters behind him when it starts
    expect(c.triggerX - front.x).toBeGreaterThan(12);
    let x = c.startX;
    let t = 0;
    while (front.x < x - 1e-6 || t === 0) {
      x += c.speed * STEP;
      t += STEP;
      front.follow({ x, dir: 1 }, x, null, STEP, false);
    }
    expect(x).toBeLessThan(c.triggerX - 2);
  }
});

it("leaves nothing behind when he is sent back", () => {
  const front = new DarkFront();
  front.follow({ x: 5, dir: 1 }, 5, null, STEP, false);
  front.follow(null, 0, null, STEP, true);
  expect(front.power).toBe(0);
});

const at = (lasts: number, over = false): Siege => ({ x: 20, dir: 1, lasts, over });

it("hits the steel when the sound says, all of it up against it, and takes a run in between, for as long as he is there", () => {
  const front = new DarkFront();
  for (let x = 0; x < 20; x += 0.065) front.follow({ x, dir: 1 }, x, null, STEP, false);
  const heard = blowsBetween(0, DARK_ROUND * 3);
  let seen = 0, back = Infinity;
  for (let t = STEP; t < DARK_ROUND * 3 - 0.3; t += STEP) {
    front.follow(null, 0, at(t), STEP, false);
    expect(front.power).toBe(1);
    back = Math.min(back, front.x);
    if (!front.blow) continue;
    expect(front.blow).toBe(heard[seen].force);
    expect(Math.abs(t - heard[seen++].at)).toBeLessThan(STEP * 1.5);
    expect(front.x).toBeGreaterThan(20 + 3);
  }
  expect(seen).toBe(heard.length);
  expect(back).toBeLessThan(20);
});

it("is still there when he comes back, and does nothing", () => {
  const front = new DarkFront();
  front.follow(null, 0, at(3), STEP, false);
  // he left in the middle of a run: it settles against the door, it does not jump
  let before = front.x;
  for (let i = 0; i < 600; i++) {
    front.follow(null, 0, at(3, true), STEP, false);
    expect(Math.abs(front.x - before)).toBeLessThan(0.5);
    expect([front.blow, front.power, front.held]).toEqual([0, 1, false]);
    before = front.x;
  }
  const again = new DarkFront();
  again.follow(null, 0, at(0, true), STEP, true);
  expect(again.x).toBeCloseTo(before, 3);
});

it("holds the picture for the first blows only, and with less motion it lies still", () => {
  const front = new DarkFront();
  front.follow(null, 0, at(1), STEP, false);
  expect(front.held).toBe(true);
  front.follow(null, 0, at(4), STEP, false);
  expect(front.held).toBe(false);
  const xs = [0.4, 1, 2.5].map((t) => (front.follow(null, 0, at(t), STEP, false, true), front.x));
  expect(new Set(xs).size).toBe(1);
});

it("puts out and shakes the lamps on its side of the door, and none on his", () => {
  const front = new DarkFront();
  front.follow({ x: 18, dir: 1 }, 18, null, 2, false);
  expect(front.spares(10, false)).toBe(0);
  // while it is after him the ones it is about to reach fail, wherever they are
  expect(front.spares(21, true)).toBeCloseTo(0.35);
  for (let t = STEP; t < DARK_ROUND; t += STEP) {
    front.follow(null, 0, at(t), STEP, false);
    for (const x of [20, 21, 24.9, 27, 29.9, 40]) expect(front.spares(x, true)).toBe(1);
    expect(front.spares(5, true)).toBe(0);
  }
  // nor when he is gone and it only lies there, nor coming from the other way
  front.follow(null, 0, at(3, true), STEP, false);
  expect([front.spares(22, true), front.spares(5, true)]).toEqual([1, 0]);
  const other = new DarkFront();
  other.follow(null, 0, { ...at(1), dir: -1 }, STEP, false);
  expect([other.spares(18, true), other.spares(35, true)]).toEqual([1, 0]);
});
