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

  describe("with the sound button in his corner", () => {
    const button = (W: number) => ({ left: W - 90, right: W - 16, top: 90, bottom: 134 });
    const covers = (p: { x: number; y: number }, w: number, h: number, b: ReturnType<typeof button>) =>
      p.x < b.right && p.x + w > b.left && p.y < b.bottom && p.y + h > b.top;

    it.each([320, 390, 768, 1024, 1280])("never covers it, wherever he is, on a %i px screen", (W) => {
      const b = button(W);
      for (const w of [30, 120, 180, 215])
        for (let headX = -60; headX <= W + 60; headX += 7)
          for (let headY = -60; headY <= 500; headY += 7) {
            const p = placeBubble(headX, headY, w, h, W, H, b);
            expect(covers(p, w, h, b), `${w} px at ${headX},${headY}`).toBe(false);
            expect(p.x >= EDGE && p.x + w <= W - EDGE).toBe(true);
          }
    });

    it("moves only when it would touch it", () => {
      expect(placeBubble(700, 400, w, h, 1280, H, button(1280))).toEqual(placeBubble(700, 400, w, h, 1280, H));
    });
  });

  it("never leaves the bottom of the screen", () => {
    const p = placeBubble(700, 2000, w, h, W, H);
    expect(p.y).toBe(H - h - EDGE);
  });
});
