import { PerspectiveCamera, Vector3 } from "three";
import { describe, expect, it, vi } from "vitest";
import { createFront } from "./room-front";
import { poufFront } from "./room-pouf";

const camera = new PerspectiveCamera(45, 1.6, 0.1, 60);
camera.position.set(0, 1.6, 5);
camera.lookAt(0, 0.2, 0);
camera.updateMatrixWorld();
const at = (x: number, y: number, z: number) => {
  const v = new Vector3(x, y, z).project(camera);
  return { x: ((v.x + 1) / 2) * 1440, y: ((1 - v.y) / 2) * 900 };
};

describe("the front of the pouf", () => {
  it("runs from its left side to its right, its lip above its foot all the way", () => {
    const ribs = poufFront(at);
    expect(ribs[0][0].x).toBeLessThan(at(-0.7, 0, 0).x);
    expect(ribs.at(-1)![0].x).toBeGreaterThan(at(0.7, 0, 0).x);
    for (const rib of ribs) expect(rib[0].y).toBeLessThan(rib.at(-1)!.y);
    // it covers what sits in the middle of the seat, up to well above the floor
    expect(ribs[Math.floor(ribs.length / 2)][0].y).toBeLessThan(at(0, 0.3, 0).y);
  });

  it("is a canvas placed in shares of the page, inside it", () => {
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
    const { canvas, copy } = createFront({ W: 1440, H: 900, shade: "#000001", ribs: poufFront(at) });
    const share = (k: "left" | "top" | "width" | "height") => parseFloat(canvas.style[k]);
    expect(share("left")).toBeGreaterThanOrEqual(0);
    expect(share("left") + share("width")).toBeLessThanOrEqual(100);
    expect(share("top") + share("height")).toBeLessThanOrEqual(100);
    // no 2D canvas: nothing to copy, and nothing breaks
    expect(() => copy({ domElement: document.createElement("canvas") } as never)).not.toThrow();
    vi.restoreAllMocks();
  });
});
