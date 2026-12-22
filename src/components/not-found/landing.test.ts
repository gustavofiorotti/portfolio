import { describe, expect, it } from "vitest";
import { findLanding, type Box } from "./landing";

const box = (left: number, top: number, right: number, bottom: number): Box => ({ left, top, right, bottom });
const lying = (at: { x: number; y: number; scale: number }, size: { w: number; h: number }) =>
  box(at.x - (size.w * at.scale) / 2, at.y - (size.h * at.scale) / 2, at.x + (size.w * at.scale) / 2, at.y + (size.h * at.scale) / 2);
const over = (a: Box, b: Box) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

describe("findLanding", () => {
  it("stays where it falls, at full size, when nothing is in the way", () => {
    const at = findLanding({ size: { w: 280, h: 200 }, floor: box(0, 600, 1440, 900), avoid: [box(230, 760, 470, 890)], wish: { x: 780, y: 780 } });
    expect(at).toEqual({ x: 780, y: 780, scale: 1 });
  });

  it("on a phone goes to the open floor between the bag, the bowl and Bobby", () => {
    const size = { w: 160, h: 118 };
    const avoid = [box(28, 530, 128, 655), box(20, 740, 114, 822), box(132, 640, 384, 830), box(110, 416, 290, 505)];
    const at = findLanding({ size, floor: box(0, 416, 390, 844), avoid, wish: { x: 200, y: 780 } });
    for (const b of avoid) expect(over(lying(at, size), b)).toBe(false);
    expect(at.scale).toBeGreaterThanOrEqual(0.7);
  });

  it("is drawn smaller, further back, where the floor is short", () => {
    const size = { w: 160, h: 118 };
    const avoid = [box(0, 500, 390, 800)];
    const at = findLanding({ size, floor: box(0, 420, 390, 800), avoid, wish: { x: 200, y: 700 } });
    expect(at.scale).toBeLessThan(0.7);
    expect(over(lying(at, size), avoid[0])).toBe(false);
  });

  it("with no free spot at all, stays on the floor", () => {
    const at = findLanding({ size: { w: 160, h: 118 }, floor: box(0, 0, 300, 300), avoid: [box(0, 0, 300, 300)], wish: { x: 150, y: 150 } });
    expect(at.x).toBeGreaterThan(0);
    expect(at.x).toBeLessThan(300);
  });
});
