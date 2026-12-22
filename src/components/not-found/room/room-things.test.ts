import { InstancedMesh, Mesh, Raycaster, Vector3, type MeshStandardMaterial, type Object3D } from "three";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createKit } from "./room-kit";
import type { Palette } from "./room-palette";
import { pouf } from "./room-pouf";
import { bag, bowl, lamp } from "./room-things";

const p = new Proxy({} as Palette, { get: () => "#808080" });
const FONTS = { display: "", sans: "", mono: "" };
const LABEL = { top: "", name: "", flavor: "", weight: "" };

/** What a ray straight down at `x`, `z` meets, nearest first. */
const under = (o: Object3D, x: number, z: number) => {
  o.updateMatrixWorld(true);
  return new Raycaster(new Vector3(x, 5, z), new Vector3(0, -1, 0)).intersectObject(o, true).map((h) => h.object);
};

describe("the room's things", () => {
  beforeEach(() => {
    // jsdom has no 2D canvas: the textures stay blank
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("never tries the flashlight's ray on the rug's tufts, the pompoms, the tokens or the contact shadows", () => {
    const kit = createKit("#000001");
    const { bed } = pouf(p, kit, 3800);
    const dish = bowl(p, kit, true);
    const sets: InstancedMesh[] = [];
    for (const o of [bed, dish]) o.traverse((c) => c instanceof InstancedMesh && sets.push(c));
    expect(sets.map((s) => s.count).sort((a, b) => a - b)).toEqual([44, 104, 3800]);
    for (const [o, points] of [[bed, [[1.05, 0.1], [0, 0], [1.17, 0.1]]], [dish, [[0, 0], [0.2, 0.1], [0.5, 0]]]] as const) {
      for (const [x, z] of points) for (const hit of under(o, x, z)) {
        expect(hit).not.toBeInstanceOf(InstancedMesh);
        expect(hit.name).not.toBe("contact");
      }
    }
    // the rug itself and the cushion still stop it
    expect(under(bed, 1.05, 0.1).length).toBeGreaterThan(0);
    expect(under(bed, 0, 0).length).toBeGreaterThan(0);
    expect(under(dish, 0, 0).length).toBeGreaterThan(0);
  });

  it("stands the bag on the floor, about 1.1 tall, its label a texture of its own", () => {
    const b = bag(p, createKit("#000001"), LABEL, FONTS);
    const body = b.children.find((c) => c.name !== "contact") as Mesh;
    body.geometry.computeBoundingBox();
    const { min, max } = body.geometry.boundingBox!;
    expect(min.y + body.position.y).toBeCloseTo(0, 1);
    expect(max.y - min.y).toBeCloseTo(1.1, 1);
    expect((body.material as MeshStandardMaterial[])[4].map).toBeTruthy();
  });

  it("bends every shape without a broken vertex", () => {
    const kit = createKit("#000001");
    for (const o of [pouf(p, kit, 10).bed, bowl(p, kit, false), bag(p, kit, LABEL, FONTS), lamp(p, kit).shade]) {
      o.traverse((c) => {
        if (!(c instanceof Mesh)) return;
        expect(c.geometry.getAttribute("position").array.every(Number.isFinite)).toBe(true);
      });
    }
  });

  it("lights each room on its own: contact shadows and glow follow the light, or the flashlight in the dark", () => {
    const kit = createKit("#000001");
    const other = createKit("#000001");
    const dish = bowl(p, kit, false);
    const still = bowl(p, other, false);
    const contact = (o: Object3D) => ((o.children.find((c) => c.name === "contact") as Mesh).material as { opacity: number }).opacity;
    expect(contact(dish)).toBe(0);
    kit.light(0, 1);
    expect(contact(dish)).toBeCloseTo(0.4);
    kit.light(1, 0);
    expect(contact(dish)).toBeCloseTo(0.5);
    expect(contact(still)).toBe(0);
  });
});
