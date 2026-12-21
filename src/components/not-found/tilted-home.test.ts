import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const css = readFileSync("src/components/not-found/not-found.css", "utf8");
/** Every rule for the home button once the 4 has knocked it (data-tilt), joined. */
const tilted = [...css.matchAll(/\.nf-root\[data-tilt="true"\] \.nf-home\s*\{([^}]*)\}/g)].map((m) => m[1]).join("\n");

describe("the home button knocked crooked by the fallen 4", () => {
  it("stays still: no animation, only the one-off knock", () => {
    expect(tilted).toMatch(/transform:/);
    expect(tilted).not.toMatch(/animation/);
    expect(tilted).not.toMatch(/transition:[^;]*(opacity|box-shadow|filter|scale)/);
  });

  it("is painted once on a layer of its own, so repaints around it don't make it pulse", () => {
    expect(tilted).toMatch(/will-change:\s*transform/);
  });
});
