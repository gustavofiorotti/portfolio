import { describe, expect, it } from "vitest";
import { bodyBox, fadeToward, figureBox, frontBlocks, glassDepth, MAX_SHADED, overlaps, restsOn, shadedBlocks, type Box } from "./depth";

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
    expect(front.has("tile")).toBe(false);
  });

  it("landing on a tile keeps him in front of both", () => {
    expect([...frontBlocks(null, nested, at(700, 200))].sort()).toEqual(["about", "tile"]);
  });
});

describe("figureBox", () => {
  it("is wider than the body, so his hands and fur count too", () => {
    const body = bodyBox(100, 50, 50), fig = figureBox(100, 50, 50);
    expect(fig.left).toBeLessThan(body.left);
    expect(fig.right).toBeGreaterThan(body.right);
    expect((fig.left + fig.right) / 2).toBe((body.left + body.right) / 2);
    expect((fig.top + fig.bottom) / 2).toBe((body.top + body.bottom) / 2);
  });
});

describe("glassDepth", () => {
  const card = box(400, 0, 400, 300);
  const fig = (x: number) => box(x - 90, 60, 180, 180); // his figure, running along the card's height

  it("is 0 while he is outside the block, even touching its edge", () => {
    expect(glassDepth(card, fig(200))).toBe(0);
    expect(glassDepth(card, fig(310))).toBe(0);
  });

  it("grows as he goes into the block, so the glass fades in instead of cutting across him", () => {
    const steps = [330, 350, 370, 390].map((x) => glassDepth(card, fig(x)));
    for (let i = 1; i < steps.length; i++) expect(steps[i]).toBeGreaterThan(steps[i - 1]);
    expect(steps[0]).toBeGreaterThan(0);
    expect(steps[0]).toBeLessThan(0.5);
  });

  it("is full once half of him is inside", () => {
    expect(glassDepth(card, fig(400))).toBeCloseTo(1, 5);
    expect(glassDepth(card, fig(600))).toBe(1);
  });
});

describe("fadeToward", () => {
  it("fades a block's glass in over about a third of a second, not at once", () => {
    const amounts = new Map<string, number>();
    const targets = new Map([["a", 1]]);
    fadeToward(amounts, targets, 1 / 60);
    expect(amounts.get("a")).toBeGreaterThan(0);
    expect(amounts.get("a")).toBeLessThan(0.2);
    for (let i = 0; i < 20; i++) fadeToward(amounts, targets, 1 / 60);
    expect(amounts.get("a")).toBeGreaterThan(0.9);
  });

  it("fades out the blocks that left the rule or have no target, then drops them", () => {
    const amounts = new Map([["a", 1], ["b", 1]]);
    expect(fadeToward(amounts, new Map([["a", 0]]), 1 / 60)).toBeGreaterThan(0.8);
    for (let i = 0; i < 60; i++) fadeToward(amounts, new Map(), 1 / 60);
    expect(amounts.size).toBe(0);
  });

  it("is frame-rate independent", () => {
    const fast = new Map<string, number>(), slow = new Map<string, number>();
    const t = new Map([["a", 1]]);
    for (let i = 0; i < 4; i++) fadeToward(fast, t, 1 / 120);
    fadeToward(slow, t, 4 / 120);
    expect(fast.get("a")).toBeCloseTo(slow.get("a")!, 5);
  });
});

describe("shadedBlocks", () => {
  it("frosts the on-screen blocks whose glass is showing, with its amount", () => {
    const blocks = new Map([...cards, ["c", box(0, 1000, 400, 300)]]);
    const amounts = new Map([["a", 0], ["b", 0.5], ["c", 1]]);
    expect(shadedBlocks(blocks, amounts, 1440, 900)).toEqual([{ box: cards.get("b"), amount: 0.5 }]);
  });

  it("never passes more blocks than the shader holds", () => {
    const many = new Map(Array.from({ length: MAX_SHADED + 4 }, (_, i) => [i, box(i * 10, 0, 5, 5)] as const));
    const amounts = new Map([...many.keys()].map((k) => [k, 1] as const));
    expect(shadedBlocks(many, amounts, 1440, 900)).toHaveLength(MAX_SHADED);
  });
});
