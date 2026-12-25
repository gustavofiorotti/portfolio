import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import en from "@/messages/en.json";
import pt from "@/messages/pt.json";
import { KEYBOARD, TOUCH } from "./commands";

const sources = ["src/game/ui", "src/game/input", "src/game/audio"].flatMap((dir) =>
  readdirSync(dir).filter((f) => /\.tsx?$/.test(f) && !f.includes(".test.") && f !== "commands.ts" && f !== "Controls.tsx").map((f) => readFileSync(join(dir, f), "utf8")));

describe("the list of controls", () => {
  it("has every key the game listens to, and none it does not", () => {
    const heard = new Set(sources.flatMap((s) => [...s.matchAll(/\b(Key[A-Z]|Arrow(?:Left|Right|Up|Down)|Space|Enter|Escape)\b/g)].map((m) => m[1])));
    expect(new Set(KEYBOARD.flatMap((c) => c.keys ?? []))).toEqual(heard);
  });

  it.each([["pt", pt.game], ["en", en.game]])("has words for all of it in %s", (_, words) => {
    for (const { does, how } of [...KEYBOARD, ...TOUCH]) {
      expect(words).toHaveProperty(does);
      if (how) expect(words).toHaveProperty(how);
    }
  });
});
