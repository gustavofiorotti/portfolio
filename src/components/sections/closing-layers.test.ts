import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/** Every z-index a selector gets in a stylesheet, media queries included. */
function layers(file: string, selector: string): number[] {
  const css = readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  return [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
    .filter(([, selectors]) => selectors.split(",").some((s) => s.trim() === selector))
    .flatMap(([, , body]) => [...body.matchAll(/z-index:\s*(-?\d+)/g)].map((m) => Number(m[1])));
}

describe("closing scene layers", () => {
  const bobby = [
    ...layers("src/app/globals.css", ".mascot-canvas"), // desktop
    ...layers("src/components/mascot/phone.css", ".bobby-room"), // phones and tablets
  ];

  it.each([".contact-whatsapp", ".site-credits"])("%s stays under Bobby on every screen", (selector) => {
    const own = layers("src/components/sections/footer.css", selector);
    expect(bobby).toHaveLength(2);
    expect(own.length).toBeGreaterThan(0);
    expect(Math.max(...own)).toBeLessThan(Math.min(...bobby));
  });
});
