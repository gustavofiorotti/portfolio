import { describe, expect, it } from "vitest";
import { bodyBox, frontBlocks, GHOST, MAX_SHADED, overlaps, restsOn, shadedBlocks, type Box } from "./depth";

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

describe("nested blocks (About and its tiles)", () => {
  const about = box(0, 0, 1000, 800, 32);
  const tile = box(500, 100, 400, 200, 22);
  const nested = new Map([["about", about], ["tile", tile]]);

  it("landing on the panel but off a tile keeps him in front of the panel only", () => {
    expect([...frontBlocks(null, nested, at(200, 600))]).toEqual(["about"]);
  });

  it("then goes behind the tile he crosses, still in front of the panel", () => {
    let front = frontBlocks(null, nested, at(200, 600));
    front = frontBlocks(front, nested, at(700, 200));
    expect([...front]).toEqual(["about"]);
    expect(shadedBlocks(nested, front, 1440, 900)).toEqual([tile]);
  });

  it("landing on a tile keeps him in front of both", () => {
    expect([...frontBlocks(null, nested, at(700, 200))].sort()).toEqual(["about", "tile"]);
  });
});

describe("shadedBlocks", () => {
  it("shades the blocks he is behind that show on screen", () => {
    const blocks = new Map([...cards, ["c", box(0, 1000, 400, 300)]]);
    expect(shadedBlocks(blocks, new Set(["a"]), 1440, 900)).toEqual([cards.get("b")]);
  });

  it("never passes more blocks than the shader holds", () => {
    const many = new Map(Array.from({ length: MAX_SHADED + 4 }, (_, i) => [i, box(i * 10, 0, 5, 5)] as const));
    expect(shadedBlocks(many, new Set(), 1440, 900)).toHaveLength(MAX_SHADED);
  });

  it("keeps him partly visible over blocks, never hidden", () => {
    expect(GHOST).toBeGreaterThan(0.2);
    expect(GHOST).toBeLessThan(1);
  });
});
