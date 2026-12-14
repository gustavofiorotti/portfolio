import { describe, expect, it } from "vitest";
import { EDGE, placeBubble } from "./bubble-place";

const W = 1440, H = 900, w = 120, h = 28;

describe("placeBubble", () => {
  it("sits centred over his head", () => {
    const p = placeBubble(700, 400, w, h, W, H);
    expect(p.x).toBe(640);
    expect(p.y + h).toBeLessThan(400);
  });

  it("stays on screen when he is thrown to the left or right edge", () => {
    expect(placeBubble(-97, 400, w, h, W, H).x).toBe(EDGE);
    expect(placeBubble(1538, 400, w, h, W, H).x).toBe(W - w - EDGE);
  });

  it("goes under him when there is no room above, at the top", () => {
    const head = 10;
    const p = placeBubble(700, head, w, h, W, H);
    expect(p.y).toBeGreaterThan(head + 100); // below his body, not over his face
    expect(placeBubble(700, -97, w, h, W, H).y).toBeGreaterThanOrEqual(EDGE);
  });

  it("never leaves the bottom of the screen", () => {
    const p = placeBubble(700, 2000, w, h, W, H);
    expect(p.y).toBe(H - h - EDGE);
  });
});
