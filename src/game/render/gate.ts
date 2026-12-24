import * as THREE from "three";
import type { Door, GameView, LevelData } from "../core/types";
import type { AirUniforms } from "./air";
import { Builder, type Paint } from "./builder";
import type { Puffs } from "./particles";
import { CASTS } from "./shadow";
import { ease, pull, spring } from "./spring";

const STEEL: Paint = { color: "#59636a", shine: 0.85, wear: 0.7 };
const PLATE: Paint = { color: "#6b767d", shine: 0.9, wear: 0.8 };
const RIB: Paint = { color: "#434b51", shine: 0.7, wear: 0.9 };
const DARK: Paint = { color: "#1b1f22", shine: 0.4, wear: 0.6 };
const RIVET: Paint = { color: "#a9b3b8", shine: 0.9, wear: 0.5, glow: 0.04 };

/** What stands over the doorway goes up this far: past the top of the picture on the tallest screen. */
const CEILING = 26;
/** How much of it is left undrawn on his side: he leans on it, and his fur is wider than his body. */
const LEANS = 0.2;
/** Its front does not come further than he does, or it would stand before half of him; behind it the wall goes on. */
const FRONT = 0.2;
const BACK = -5;

/** Riveted steel, from `y` up: the faces that show are the one towards us and the one to the right. */
function wallOf(b: Builder, x: number, y: number, w: number, h: number, front: number) {
  const deep = front - BACK, z = (front + BACK) / 2;
  b.block(x, y, z, w, h, deep, STEEL);
  const rows = Math.max(1, Math.round(h / 1.3)), tall = h / rows;
  for (let i = 0; i < rows; i++) {
    const at = y + i * tall;
    b.block(x - 0.03, at - 0.05, z + 0.03, w + 0.08, 0.1, deep + 0.04, RIB);
    b.block(x + 0.1, at + 0.14, front, w - 0.2, tall - 0.28, 0.07, PLATE);
    for (let k = 0; k < 4; k++) {
      const from = front - 0.12 - k * 1.25;
      b.block(x + w - 0.02, at + 0.14, from - 0.56, 0.05, tall - 0.28, 1.05, PLATE);
      for (const up of [0.22, tall - 0.27]) for (const dz of [0.14, 0.94]) b.block(x + w + 0.02, at + up, from - dz, 0.04, 0.06, 0.06, RIVET);
    }
    for (const up of [0.2, tall - 0.26]) for (const rx of [0.15, w - 0.21]) b.block(x + rx, at + up, front + 0.05, 0.06, 0.06, 0.04, RIVET);
  }
}

/**
 * The door that comes down between him and the dark: steel from the floor to the ceiling, so there
 * is nothing to go over. It slams, the floor jumps, and what is behind it throws itself against it.
 */
export class Gate {
  readonly group = new THREE.Group();
  /** How much the floor shakes, 0..1. */
  shake = 0;
  private readonly door: Door;
  private readonly at: number;
  private readonly leaf: THREE.Mesh;
  private readonly frame: THREE.Mesh;
  private readonly knock = spring(0);
  private readonly shove = spring(0);
  private readonly edge = new THREE.Vector3();
  /** World x of its face, and how high its lower edge is now: over that nothing gets by. */
  private readonly x: number;
  private bottom: number;
  private was = 1;
  /** 0..1: how safe it is by now on his side, and how much the picture stays to see it held. */
  private safe = 0;
  private stay = 0;

  constructor(level: LevelData, world: THREE.Material) {
    this.at = level.doors.findIndex((d) => d.shutsPast !== undefined);
    const d = (this.door = level.doors[this.at]);
    const w = d.w - LEANS;
    this.x = d.x - 0.05;
    this.bottom = d.y + d.h;
    const leaf = new Builder();
    wallOf(leaf, 0, 0, w, d.h, FRONT);
    leaf.block(-0.05, 0, (FRONT + BACK) / 2 + 0.03, w + 0.1, 0.28, FRONT - BACK + 0.06, DARK);
    this.leaf = new THREE.Mesh(leaf.build(), world);

    // what it comes down from, wide enough to hold it, and the rail it runs in behind the way
    const f = new Builder();
    const top = d.y + d.h;
    wallOf(f, d.x - 0.22, top, w + 0.44, CEILING, FRONT + 0.55);
    f.block(d.x - 0.34, top - 0.06, (FRONT + 0.6 + BACK) / 2, w + 0.68, 0.34, FRONT + 0.7 - BACK, DARK);
    f.block(d.x - 0.16, d.y, BACK + 0.6, w + 0.32, d.h, 1.2, RIB);
    this.frame = new THREE.Mesh(f.build(), world);
    for (const m of [this.leaf, this.frame]) m.layers.enable(CASTS);
    this.group.add(this.leaf, this.frame);
  }

  /** Where its face is once it is all the way down; null: something could still get by. */
  get shutAt(): number | null {
    return this.was <= 0 ? this.x : null;
  }

  /** Keeps the dark on its side of the steel. `leak`: how much of it squeezes through, 0..1. */
  hold(air: AirUniforms, camera: THREE.Camera, leak: number, on: boolean) {
    this.edge.set(this.x, this.bottom, FRONT).project(camera);
    // shut, there is no under it either
    air.uDarkWall.value.set((this.edge.x + 1) / 2, this.was <= 0 ? -1 : (this.edge.y + 1) / 2, leak, on ? 1 + this.safe : 0);
  }

  /**
   * How far back the picture waits, in meters, so the door is still in it while the dark is at it (`held`).
   * `x`: the middle of the picture; `half`: from there to its edge; `him`: never let out on the other side.
   */
  linger(held: boolean, x: number, half: number, him: number, dt: number): number {
    this.stay = ease(this.stay, held && this.was <= 0 ? 1 : 0, held ? 4 : 1.3, dt);
    return this.stay * Math.max(0, Math.min(x - half - this.x + Math.min(3.2, half * 0.3), 6.5, x + half * 0.6 - him));
  }

  static in(level: LevelData) {
    return level.doors.some((d) => d.shutsPast !== undefined);
  }

  /** `struck`: how hard the dark hits it in this very frame, 0..1. */
  draw(prev: GameView, next: GameView, alpha: number, cut: boolean, struck: number, time: number, dt: number, puffs: Puffs, still: boolean) {
    const d = this.door;
    const b = next.doors[this.at];
    if (!b) return;
    const a = cut ? b : (prev.doors[this.at] ?? b);
    const open = a.open + (b.open - a.open) * alpha;
    this.shake = Math.max(0, this.shake - dt * 2.4);
    if (open <= 0 && this.was > 0 && !cut && !still) {
      this.knock.velocity += 1.6;
      this.shake = 1;
      for (const [x, force] of [[-0.2, 1], [d.w + 0.1, 1], [d.w + 0.5, 0.7]]) puffs.dust(time, d.x + x, d.y, force);
    }
    if (struck && open <= 0 && !still) {
      this.shove.velocity += struck * 3.4;
      // the whole picture only while it is held on the door
      this.shake = Math.max(this.shake, struck * (0.3 + 0.4 * this.stay));
      puffs.dust(time, d.x + d.w + 0.1, d.y, struck * 0.8);
      // what the blow shakes off the lintel
      puffs.dust(time, d.x + d.w, d.y + d.h, struck * 0.8);
      puffs.sparks(time, d.x + d.w, d.y + d.h * 0.5, Math.round(struck * 7), 2.2);
    }
    this.was = open;
    this.safe = cut ? (open <= 0 ? 1 : 0) : ease(this.safe, open <= 0 ? 1 : 0, 3, dt);
    pull(this.knock, 0, 420, 12, dt);
    pull(this.shove, 0, 520, 9, dt);
    this.bottom = d.y + open * d.h;
    this.leaf.position.set(d.x + this.shove.value, this.bottom + Math.max(0, this.knock.value), 0);
    this.leaf.rotation.z = -this.shove.value * 0.16;
  }

  dispose() {
    this.leaf.geometry.dispose();
    this.frame.geometry.dispose();
  }
}
