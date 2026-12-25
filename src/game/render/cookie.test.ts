import { describe, expect, it } from "vitest";
import type { LevelData } from "../core/types";
import { buildCookie } from "./cookie";

const level = { width: 900, sections: [{ id: "a", fromX: 0, toX: 450, theme: "under-page" }, { id: "b", fromX: 450, toX: 900, theme: "card-depot" }] } as unknown as LevelData;

describe("the ceiling's gaps on a long level", () => {
  const cookie = buildCookie(level);
  /** The brightness at a place, read through whichever stretch is in use when the camera is at `eye`. */
  const read = (eye: number, x: number, row: number) => {
    const t = cookie.follow(eye);
    const { data, width } = t.image as unknown as { data: Uint8Array; width: number };
    const px = Math.round((x - cookie.box.x) * cookie.box.z * width);
    expect(px).toBeGreaterThanOrEqual(0);
    expect(px).toBeLessThan(width);
    return data[row * width + px];
  };

  it("covers what the camera sees all the way, and never changes the light when it swaps", () => {
    for (let eye = 0; eye <= 900; eye += 7) {
      for (const dx of [-13, 0, 13]) expect(read(eye, eye + dx, 90)).toBe(read(eye + 5, eye + dx, 90));
    }
  });
});
