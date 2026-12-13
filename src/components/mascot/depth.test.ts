import { describe, expect, it } from "vitest";
import { bodyBox, depthMask, frontBlocks, GHOST, overlaps, restsOn, type Box } from "./depth";

const box = (left: number, top: number, w: number, h: number, radius = 0): Box => ({ left, top, right: left + w, bottom: top + h, radius });
// two cards stacked in a column, with a gap between them
const cards = new Map([
  ["a", box(0, 0, 400, 300, 28)],
  ["b", box(0, 400, 400, 300, 28)],
]);
const at = (x: number, y: number) => box(x - 45, y - 45, 90, 90);

describe("bodyBox", () => {
  it("centres the body under the point above his head", () => {
    const b = bodyBox(100, 50, 50);
    expect((b.left + b.right) / 2).toBe(100);
    expect((b.top + b.bottom) / 2).toBe(50 + 1.3 * 50);
    expect(b.right - b.left).toBe(90);
  });
});

describe("overlaps", () => {
  it("needs the boxes to share area, not just an edge", () => {
    expect(overlaps(box(0, 0, 10, 10), box(5, 5, 10, 10))).toBe(true);
    expect(overlaps(box(0, 0, 10, 10), box(10, 0, 10, 10))).toBe(false);
  });
});

describe("restsOn", () => {
  it("needs the middle of his body inside the block", () => {
    expect(restsOn(cards.get("a")!, at(200, 290))).toBe(true);
    expect(restsOn(cards.get("a")!, at(200, 310))).toBe(false);
  });
});

describe("frontBlocks", () => {
  it("starts in front of the block he landed on, and behind every other one", () => {
    expect([...frontBlocks(null, cards, at(200, 150))]).toEqual(["a"]);
  });

  it("starts behind everything when he landed on the page background", () => {
    expect(frontBlocks(null, cards, at(600, 150)).size).toBe(0);
  });

  it("does not count a landing that only brushes a block's edge", () => {
    expect(frontBlocks(null, cards, at(200, 330)).size).toBe(0); // body overlaps a's bottom by 15 px
  });

  it("stays in front while he walks off the landing block until his body leaves it", () => {
    let front = frontBlocks(null, cards, at(200, 280));
    front = frontBlocks(front, cards, at(200, 320)); // centre past the edge, body still on it
    expect([...front]).toEqual(["a"]);
  });

  it("stays in front of the landing block while he is still over it", () => {
    let front = frontBlocks(null, cards, at(200, 150));
    front = frontBlocks(front, cards, at(200, 250));
    expect([...front]).toEqual(["a"]);
  });

  it("goes behind the next block he crosses", () => {
    let front = frontBlocks(null, cards, at(200, 150));
    front = frontBlocks(front, cards, at(200, 350)); // the gap
    front = frontBlocks(front, cards, at(200, 500)); // over b
    expect(front.has("b")).toBe(false);
  });

  it("does not come back in front of the landing block once he left it", () => {
    let front = frontBlocks(null, cards, at(200, 150));
    front = frontBlocks(front, cards, at(600, 150));
    front = frontBlocks(front, cards, at(200, 150));
    expect(front.size).toBe(0);
  });

  it("forgets blocks that scrolled away", () => {
    const front = frontBlocks(null, cards, at(200, 150));
    expect(frontBlocks(front, new Map([["b", cards.get("b")!]]), at(200, 150)).size).toBe(0);
  });
});

describe("depthMask", () => {
  it("is none when he is behind no block on screen", () => {
    expect(depthMask(1440, 900, [])).toBe("none");
    expect(depthMask(1440, 900, [box(0, 1000, 400, 300)])).toBe("none");
  });

  it("leaves a ghost of him over each block he is behind, with the block's corners", () => {
    const mask = depthMask(1440, 900, [box(10, 20, 400, 300, 28)]);
    expect(mask.startsWith('url("data:image/svg+xml,')).toBe(true);
    const svg = decodeURIComponent(mask.slice(24, -2));
    expect(svg).toContain('width="1440" height="900"');
    expect(svg).toContain('<rect x="10" y="20" width="400" height="300" rx="28" fill="black"');
    expect(svg).toContain(`fill-opacity="${1 - GHOST}"`);
  });

  it("keeps him partly visible over blocks, never hidden", () => {
    expect(GHOST).toBeGreaterThan(0.2);
    expect(GHOST).toBeLessThan(1);
  });
});
