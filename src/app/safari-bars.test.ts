import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const css = readdirSync("src", { recursive: true, encoding: "utf8" })
  .filter((f) => f.endsWith(".css"))
  .map((f) => readFileSync(join("src", f), "utf8").replace(/\/\*[\s\S]*?\*\//g, ""))
  .join("\n");

/** Every declaration written for exactly this selector. */
const rule = (selector: string) =>
  [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter(([, s]) => s.trim() === selector).map(([, , body]) => body).join(";");

describe("wrappers as wide as the screen that only place their children", () => {
  // jsdom has no layout and only Safari draws the band: this guards the rule, the iOS simulator the result
  it.each([
    [".site-header", ".site-header > *"],
    [".bobby-room", ".bobby-home"],
  ])("%s is hidden, or Safari's bars stay opaque, and what it holds is not", (wrapper, inside) => {
    expect(rule(wrapper)).toMatch(/visibility:\s*hidden/);
    expect(rule(inside)).toMatch(/visibility:\s*visible/);
  });
});
