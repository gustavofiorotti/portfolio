import { describe, expect, it } from "vitest";
import { findLanding, type Box } from "./landing";

const box = (left: number, top: number, right: number, bottom: number): Box => ({ left, top, right, bottom });
const whole = ({ w, h }: { w: number; h: number }) => [box(-w / 2, -h / 2, w / 2, h / 2)];
const lying = (at: { x: number; y: number }, size: { w: number; h: number }) =>
  box(at.x - (size.w) / 2, at.y - (size.h) / 2, at.x + (size.w) / 2, at.y + (size.h) / 2);
const over = (a: Box, b: Box) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

describe("findLanding", () => {
  it("stays where it falls when nothing is in the way", () => {
    const at = findLanding({ shape: whole({ w: 280, h: 200 }), floor: box(0, 600, 1440, 900), avoid: [box(230, 760, 470, 890)], wish: { x: 780, y: 780 } });
    expect(at).toEqual({ x: 780, y: 780 });
  });

  it("goes to the open floor when his things are in the way", () => {
    const size = { w: 160, h: 118 };
    const avoid = [box(20, 740, 114, 822), box(232, 640, 384, 830), box(110, 416, 290, 505)];
    const at = findLanding({ shape: whole(size), floor: box(0, 416, 390, 844), avoid, wish: { x: 200, y: 780 } });
    for (const b of avoid) expect(over(lying(at, size), b)).toBe(false);
  });

  it("fits its real shape round a thing, not just the box around it", () => {
    // an L: a tall left arm and a long foot; the button hangs over the foot
    const shape = [box(-100, -80, -50, 80), box(-100, 30, 100, 80)];
    const button = box(160, 0, 300, 100);
    const at = findLanding({ shape, floor: box(0, 0, 400, 180), avoid: [button, box(0, 0, 90, 180)], wish: { x: 200, y: 90 } });
    for (const s of shape) expect(over(box(at.x + s.left, at.y + s.top, at.x + s.right, at.y + s.bottom), button)).toBe(false);
  });

  it("where nothing its size is free, covers the least", () => {
    const size = { w: 160, h: 118 };
    // only a 40 px strip is open, along the top
    const at = findLanding({ shape: whole(size), floor: box(0, 420, 390, 800), avoid: [box(0, 460, 390, 800)], wish: { x: 200, y: 700 } });
    expect(at.y).toBeCloseTo(420 + 118 / 2 + 6);
  });

  it("with no free spot at all, stays on the floor", () => {
    const at = findLanding({ shape: whole({ w: 160, h: 118 }), floor: box(0, 0, 300, 300), avoid: [box(0, 0, 300, 300)], wish: { x: 150, y: 150 } });
    expect(at.x).toBeGreaterThan(0);
    expect(at.x).toBeLessThan(300);
  });
});
