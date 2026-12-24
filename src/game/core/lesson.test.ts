import { expect, it } from "vitest";
import { JOURNEY } from "../levels/journey";
import { createLesson } from "./lesson";
import { NO_INPUT } from "./sim";

const at = (x: number, facing: 1 | -1 = 1) => ({ x, y: 0, facing });

it("shows both ways to walk, and each goes with its own key", () => {
  const lesson = createLesson(JOURNEY.solids);
  const { x } = JOURNEY.start;
  expect(lesson(NO_INPUT, at(x))).toEqual(["left", "right"]);
  expect(lesson({ ...NO_INPUT, right: true }, at(x))).toEqual(["left"]);
  expect(lesson({ ...NO_INPUT, left: true }, at(x))).toEqual([]);
});

it("shows the jump at the first thing in the way, whichever way he goes, until he jumps", () => {
  for (const [key, facing] of [["right", 1], ["left", -1]] as const) {
    const lesson = createLesson(JOURNEY.solids);
    let x = JOURNEY.start.x, shown: string[] = [];
    for (let i = 0; i < 200 && !shown.includes("jump"); i++) shown = lesson({ ...NO_INPUT, [key]: true }, at((x += facing * 0.05), facing));
    expect(shown).toEqual(["jump"]);
    expect(lesson(NO_INPUT, at(x, facing))).toEqual(["jump"]);
    expect(lesson({ ...NO_INPUT, jump: true }, at(x, facing))).toEqual([]);
  }
});

it("says nothing about the jump to who has already found it", () => {
  const lesson = createLesson(JOURNEY.solids);
  lesson({ left: true, right: true, jump: true }, at(JOURNEY.start.x));
  expect(lesson(NO_INPUT, at(11.5))).toEqual([]);
});
