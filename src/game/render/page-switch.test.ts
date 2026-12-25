import { describe, expect, it } from "vitest";
import { homecoming } from "./page-switch";

describe("the light reaching the page's switch", () => {
  it("stays on it for a moment, and only changes place when nothing can be seen", () => {
    expect(homecoming(-1)).toEqual({ lit: 0, white: 0, home: false });
    expect(homecoming(1.5)).toMatchObject({ lit: 1, white: 0, home: false });
    let was = false;
    for (let s = 0; s < 6; s += 1 / 60) {
      const h = homecoming(s);
      if (h.home !== was) expect(h.white).toBeGreaterThan(0.97);
      was = h.home;
    }
    expect(homecoming(5)).toMatchObject({ white: 0, home: true });
  });
});
