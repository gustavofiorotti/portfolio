import * as THREE from "three";
import type { Crumble, LevelData } from "../core/types";
import { Builder } from "./builder";
import { Debris, type Piece } from "./debris";
import { random, type Random } from "./random";
import { CASTS } from "./shadow";

const COUNT = 26;
const SHAPES = 9;
/** Cards that can be in pieces at the same time. */
const SETS = 3;
const FACES = ["#8b8174", "#9a8f80", "#7c7469"];
/** What the wood is like inside, where it tore. */
const RAW = "#c09a62";

/** A long piece torn off along the grain: straight sides, and ends in points. */
function splinter(rnd: Random, long: number, wide: number): THREE.BufferGeometry {
  const [a, b] = [long / 2, wide / 2];
  const outline = [[-a * rnd.range(0.5, 0.8), -b], [a * rnd.range(0.5, 0.75), -b], [a, -b * rnd.range(0.1, 0.8)], [a * rnd.range(0.55, 0.75), 0], [a * rnd.range(0.75, 0.95), b * 0.6], [a * 0.5, b], [-a * 0.6, b], [-a, b * rnd.range(0, 0.7)], [-a * rnd.range(0.6, 0.8), -b * 0.2]];
  const shape = (k: number) => new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x * k, y * k)));
  const thick = rnd.range(0.035, 0.065);
  return new Builder()
    .extrude(shape(1), thick, { color: RAW, wear: 0.7, glow: 0.05 }, { rx: -Math.PI / 2 })
    .extrude(shape(0.86), thick * 1.3, { color: rnd.pick(FACES), wear: 1 }, { rx: -Math.PI / 2, y: -thick * 0.15 })
    .build();
}

/** Where the pieces of a card start and how they leave: up, and away from the head that came through at `x`. */
export function burstOf(c: Pick<Crumble, "x" | "y" | "w" | "h">, x: number, rnd: Random, n = COUNT): Omit<Piece, "mesh">[] {
  return Array.from({ length: n }, (_, i) => {
    const at = c.x + (c.w * (i + rnd.range(0.2, 0.8))) / n;
    const away = at - x;
    // the nearer to the blow the higher it goes
    const near = Math.exp(-Math.abs(away) * 0.9);
    return {
      home: new THREE.Vector3(at, c.y + c.h * rnd.range(0.4, 1), rnd.range(-1.2, 0.8)),
      speed: new THREE.Vector3(away * rnd.range(1.6, 3.4) + rnd.range(-0.9, 0.9), rnd.range(4.6, 7) + near * rnd.range(1, 4), rnd.range(-0.8, 1.5)),
      spin: new THREE.Vector3(rnd.range(-8, 8), rnd.range(-5, 5), rnd.range(-11, 11)),
      wait: 0,
    };
  });
}

/** Cards broken from below: what they were made of flies up, turns over and comes down all around. */
export class Splinters {
  readonly group = new THREE.Group();
  private readonly shapes: THREE.BufferGeometry[];
  private readonly sets;
  private readonly rnd = random(515);
  private next = 0;

  constructor(level: LevelData, world: THREE.Material) {
    const rnd = random(77);
    this.shapes = Array.from({ length: SHAPES }, (_, i) => splinter(rnd, i < 5 ? rnd.range(0.5, 0.95) : rnd.range(0.18, 0.4), i < 5 ? rnd.range(0.14, 0.26) : rnd.range(0.07, 0.13)));
    this.sets = Array.from({ length: SETS }, () => {
      const group = new THREE.Group();
      const meshes = Array.from({ length: COUNT }, (_, i) => {
        const mesh = new THREE.Mesh(this.shapes[i % SHAPES], world);
        mesh.layers.enable(CASTS);
        group.add(mesh);
        return mesh;
      });
      this.group.add(group);
      return { meshes, debris: new Debris(group, level), card: -1, left: 1 };
    });
  }

  /** `card`: which one it was, to take its pieces away when it is whole again. */
  burst(card: number, c: Crumble, x: number) {
    const set = this.sets[this.next++ % SETS];
    set.card = card;
    set.left = 1;
    set.debris.launch(burstOf(c, x, this.rnd).map((p, i) => {
      set.meshes[i].rotation.set(0, this.rnd.range(-0.5, 0.5), 0);
      return { ...p, mesh: set.meshes[i] };
    }), c.y);
  }

  /** `whole(i)`: that card is in its place again. */
  draw(whole: (card: number) => boolean, cut: boolean, dt: number) {
    for (const set of this.sets) {
      if (set.card < 0) continue;
      if (whole(set.card)) set.left -= dt * 2.5;
      if (cut || set.left <= 0) {
        set.debris.clear();
        set.card = -1;
        continue;
      }
      set.debris.move(dt);
      for (const m of set.meshes) m.scale.setScalar(set.left);
    }
  }

  dispose() {
    for (const s of this.shapes) s.dispose();
  }
}
