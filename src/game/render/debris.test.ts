import * as THREE from "three";
import { expect, it } from "vitest";
import { Debris, floorUnder } from "./debris";
import { random } from "./random";
import { burstOf } from "./splinters";

const level = { solids: [{ x: -20, y: -6, w: 40, h: 6, kind: "ground" as const }, { x: 3, y: 0, w: 2, h: 1, kind: "ledge" as const }] };
const card = { x: 0, y: 2, w: 2, h: 0.3 };

it("finds the floor under a point, and none over a hole or from under it", () => {
  expect(floorUnder(level, 1, 2)).toBe(0);
  expect(floorUnder(level, 4, 2)).toBe(1);
  expect(floorUnder(level, 4, 0.5)).toBe(0);
  expect(floorUnder(level, 30, 2)).toBe(-Infinity);
});

it("a card broken by his head goes up, all of it, before it comes down and lies on the floor", () => {
  const debris = new Debris(new THREE.Group(), level);
  const pieces = burstOf(card, 0.6, random(4)).map((p) => ({ ...p, mesh: new THREE.Mesh() }));
  debris.launch(pieces, card.y);
  const ys = () => pieces.map((p) => p.mesh.position.y);
  for (let i = 0; i < 12; i++) debris.move(1 / 60);
  pieces.forEach((p) => expect(p.mesh.position.y).toBeGreaterThan(p.home.y + 0.5));
  let hits = 0;
  for (let i = 0; i < 240; i++) debris.move(1 / 60, () => hits++);
  expect(hits).toBeGreaterThan(pieces.length / 2);
  for (const y of ys()) expect(Math.min(Math.abs(y - 0.05), Math.abs(y - 1.05))).toBeLessThan(1e-6);
});
