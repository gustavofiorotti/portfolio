import { describe, expect, it } from "vitest";
import { HEADER_BOX, headerBox } from "./header-box";

/** Vertical space (px) the classes take in the flow at a breakpoint: padding top + bottom + margin bottom. */
function flowSpace(classes: string, breakpoint: "base" | "sm"): number {
  const pick = (prop: "py" | "mb") => {
    const find = (prefix: string) => classes.split(" ").find((c) => c.startsWith(`${prefix}${prop}-`));
    const cls = (breakpoint === "sm" && find("sm:")) || find("");
    if (!cls) return 0;
    return Number(cls.split("-").pop()) * 4;
  };
  return pick("py") * 2 + pick("mb");
}

describe("headerBox", () => {
  it("keeps the header's in-flow height when it tightens on scroll, so the page below does not jump", () => {
    for (const bp of ["base", "sm"] as const) {
      expect(flowSpace(HEADER_BOX.scrolled, bp)).toBe(flowSpace(HEADER_BOX.top, bp));
    }
  });

  it("still tightens the pill itself", () => {
    expect(flowSpace(HEADER_BOX.scrolled.replace(/\b(sm:)?mb-\S+/g, ""), "sm")).toBeLessThan(flowSpace(HEADER_BOX.top, "sm"));
  });

  it("picks the box by scroll state", () => {
    expect(headerBox(true)).toBe(HEADER_BOX.scrolled);
    expect(headerBox(false)).toBe(HEADER_BOX.top);
  });
});
