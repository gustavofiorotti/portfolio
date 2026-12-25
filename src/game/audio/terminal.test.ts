import { describe, expect, it } from "vitest";
import { TUNE } from "./music";
import { answer } from "./terminal";

describe("the answer a token brings", () => {
  const answers = Array.from({ length: 12 }, (_, i) => ({ top: TUNE[i] + 12, notes: answer(TUNE[i] + 12, i + 1) }));

  it("climbs, and ends on the note of the tune", () => {
    for (const { top, notes } of answers) {
      expect(notes).toEqual([...notes].sort((a, b) => a - b));
      expect(notes.at(-1)).toBe(top);
      expect(new Set(notes).size).toBe(notes.length);
    }
  });

  it("grows with the tokens he has", () => {
    expect(answers.map((a) => a.notes.length)).toEqual([4, 4, 4, 5, 5, 5, 6, 6, 6, 7, 7, 7]);
  });
});
