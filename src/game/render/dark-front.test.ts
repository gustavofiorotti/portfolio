import { expect, it } from "vitest";
import { STEP } from "../core/tuning";
import { JOURNEY } from "../levels/journey";
import { DarkFront } from "./dark-front";

it("comes in from out of the picture and is in its true place long before it could reach him", () => {
  for (const c of JOURNEY.chases) {
    const front = new DarkFront();
    front.follow({ x: c.startX, dir: 1 }, c.startX, STEP, false);
    // the view shows about six meters behind him when it starts
    expect(c.triggerX - front.x).toBeGreaterThan(12);
    let x = c.startX;
    let t = 0;
    while (front.x < x - 1e-6 || t === 0) {
      x += c.speed * STEP;
      t += STEP;
      front.follow({ x, dir: 1 }, x, STEP, false);
    }
    expect(x).toBeLessThan(c.triggerX - 2);
  }
});

it("draws back out of the picture instead of fading where it stood", () => {
  const front = new DarkFront();
  for (let x = 0; x < 20; x += 0.065) front.follow({ x, dir: 1 }, x, STEP, false);
  const stood = front.x;
  while (front.power === 1) front.follow(null, 0, STEP, false);
  expect(stood - front.x).toBeGreaterThan(7);
  for (let i = 0; i < 60; i++) front.follow(null, 0, STEP, false);
  expect(front.power).toBe(0);
});

it("leaves nothing behind when he is sent back", () => {
  const front = new DarkFront();
  front.follow({ x: 5, dir: 1 }, 5, STEP, false);
  front.follow(null, 0, STEP, true);
  expect(front.power).toBe(0);
});
