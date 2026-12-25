import { describe, expect, it } from "vitest";
import { MORPHS } from "./MorphIcon";
import { SPEAKER_OFF, SPEAKER_ON } from "./morph-icons";

const shape = (d: string) => d.replace(/-?\d*\.?\d+/g, "n");

describe("morph pairs", () => {
  it("share the same commands, so every number has a partner", () => {
    for (const { from, to } of [...Object.values(MORPHS), { from: SPEAKER_OFF, to: SPEAKER_ON }]) expect(shape(to)).toBe(shape(from));
  });
});
