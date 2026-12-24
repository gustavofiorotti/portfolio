import * as THREE from "three";
import { expect, it } from "vitest";
import { airUniforms } from "./air";
import { Character } from "./character";

it("stands straight again after going off like a leaf", () => {
  const none = new THREE.Texture();
  const cookie = { texture: none, box: new THREE.Vector4() } as unknown as Parameters<typeof airUniforms>[0];
  const gufi = new Character(airUniforms(cookie, none, new THREE.DepthTexture(1, 1)), { color: "#f00", eyes: "#fff", eyeGlow: 0, strands: 20, height: 1, seed: 1, fill: 0 });
  gufi.pose(0, 0, 0, 1, 0, 0, 0, 0);
  gufi.flatten({ w: 1.12, h: 1.12, d: 0.06 });
  gufi.hover(1, -2, 2.75, 0.5, 0.4, 0.3);
  expect(gufi.group.rotation.x).toBeCloseTo(0.4);
  gufi.pose(5, 1, 0, 1, 0, 0.2, 0, 0);
  const { rotation: r, position: p, scale: s } = gufi.group;
  expect([r.x, r.y, r.z]).toEqual([0, 0, -0.2]);
  expect([p.x, p.y, p.z]).toEqual([5, 1, 0]);
  expect(s.z).toBeCloseTo(s.x);
  gufi.dispose();
});
