import { expect, it } from "vitest";
import { createSteer } from "./steer";

it("turns when the thumb slides over, not when it trembles in the middle", () => {
  const s = createSteer();
  expect(s.down(1, -40)).toBe("left");
  expect(s.move(1, 5)).toBe("left");
  expect(s.move(1, 12)).toBe("right");
  expect(s.move(1, -5)).toBe("right");
  expect(s.up(1)).toBeNull();
});

it("the last finger leads, and the one still down takes over when it leaves", () => {
  const s = createSteer();
  s.down(1, -40);
  expect(s.down(2, 40)).toBe("right");
  expect(s.move(1, -60)).toBe("right");
  expect(s.up(2)).toBe("left");
});

it("ignores a finger that never landed on it", () => {
  expect(createSteer().move(9, 50)).toBeNull();
});
