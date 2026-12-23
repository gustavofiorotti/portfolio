import { expect, it } from "vitest";
import { NO_INPUT } from "../core/sim";
import { createPresses } from "./presses";

it("a tap that starts and ends between two steps still jumps, once", () => {
  const p = createPresses();
  p.set("jump", true);
  p.set("jump", false);
  expect(p.take().jump).toBe(true);
  expect(p.take()).toEqual(NO_INPUT);
});

it("a held button stays down until it is let go", () => {
  const p = createPresses();
  p.set("jump", true);
  p.set("right", true);
  p.take();
  expect(p.take()).toMatchObject({ jump: true, right: true });
  p.release();
  expect(p.take()).toEqual(NO_INPUT);
});
