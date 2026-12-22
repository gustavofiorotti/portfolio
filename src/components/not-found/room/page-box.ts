import { Box3, Vector3, type Camera, type Object3D } from "three";
import type { Box } from "./room-layout";

/** The box a thing takes on the page (px), without the soft dark around its foot: that is floor. */
export function pageBox(thing: Object3D, camera: Camera, W: number, H: number): Box {
  const v = new Vector3();
  const b = new Box3();
  const box = { l: Infinity, r: -Infinity, t: Infinity, b: -Infinity };
  for (const part of thing.children) {
    if (part.name === "contact") continue;
    b.setFromObject(part);
    for (let i = 0; i < 8; i++) {
      v.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).project(camera);
      const x = ((v.x + 1) / 2) * W;
      const y = ((1 - v.y) / 2) * H;
      box.l = Math.min(box.l, x);
      box.r = Math.max(box.r, x);
      box.t = Math.min(box.t, y);
      box.b = Math.max(box.b, y);
    }
  }
  return box;
}
