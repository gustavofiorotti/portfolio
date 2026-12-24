import * as THREE from "three";
import { FIX_AT, FIX_FLIES, reunionOf } from "../core/reunion";
import type { GameView, LevelData } from "../core/types";
import type { AirUniforms } from "./air";
import { Builder, type Paint } from "./builder";
import { act } from "./drafts";
import type { Puffs } from "./particles";
import { halo } from "./props";
import { CASTS } from "./shadow";

const CHINA: Paint = { color: "#d9d2c4", shine: 0.6, wear: 0.3 };
const EDGE: Paint = { color: "#a79d8c", wear: 0.5 };
const METAL: Paint = { color: "#4b4f50", shine: 0.5, wear: 0.8 };
const DARK: Paint = { color: "#17191b", wear: 0.5 };
const RED: Paint = { color: "#b5342a", glow: 0.25, wear: 0.2 };
const GOLD = new THREE.Color("#ffb45e"), CRACK = new THREE.Color("#2a2420");

/** Where it hangs, from Bobby: over Gufi's head, behind everyone. */
export const POST = { dx: -1.35, y: 2.95, z: -2.75 };

/** The plate as it broke, around its own middle: one piece for each draft, big, big and small. */
const SHARDS = [
  [[-0.78, -0.25], [-0.78, 0.92], [-0.64, 1.08], [0.1, 1.08], [-0.06, 0.52], [0.2, 0.1], [-0.14, -0.36]],
  [[0.1, 1.08], [0.64, 1.08], [0.78, 0.92], [0.78, -0.52], [0.32, -0.26], [-0.14, -0.36], [0.2, 0.1], [-0.06, 0.52]],
  [[-0.78, -0.25], [-0.14, -0.36], [0.32, -0.26], [0.78, -0.52], [0.78, -0.92], [0.64, -1.08], [-0.64, -1.08], [-0.78, -0.92]],
];
const SEAMS = [[[0.1, 1.08], [-0.06, 0.52], [0.2, 0.1], [-0.14, -0.36]], [[-0.78, -0.25], [-0.14, -0.36], [0.32, -0.26], [0.78, -0.52]]];
/** How high over its feet each draft holds its piece, and how big the piece is around its own middle. */
const HELD = [1.5, 1.65, 1.0];
const MIDDLE = [[-0.38, 0.36], [0.38, 0.34], [0, -0.68]];

const smooth = THREE.MathUtils.smoothstep;
const mix = THREE.MathUtils.lerp;

/** How far one of the pieces is into its flight to the plate, 0..1. `n` 3: the key. */
export const flown = (n: number, since: number, build: number) => Math.min(1, Math.max(0, (since - build - FIX_AT[n]) / FIX_FLIES));

/**
 * The switch Bobby tore off the page: he dragged its frame here and never got it to work. The drafts
 * come in with the pieces they found, and all of them put it together again; the cracks stay, gold.
 */
export class Rebuild {
  readonly group = new THREE.Group();
  readonly lamp = { position: new THREE.Vector3(), power: 0 };
  private readonly pieces: THREE.Mesh[];
  private readonly seams: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  private readonly glow;
  private readonly at: THREE.Vector3;
  private readonly done = [false, false, false, false];

  constructor(private readonly level: LevelData, world: THREE.Material, air: AirUniforms) {
    const { x, y } = level.bobby;
    this.at = new THREE.Vector3(x + POST.dx, y + POST.y, POST.z);
    // two boards nailed together, what is left of the wall box, and the wires that hung out of it
    const post = new Builder();
    for (const dx of [-0.55, 0.55]) post.slab(0.16, POST.y + 0.9, 0.12, 0.03, { color: "#5d3d27", wear: 0.8 }, { x: dx, y: (0.9 - POST.y) / 2, z: -0.22, rz: dx * -0.05 });
    post.slab(1.7, 0.16, 0.1, 0.03, { color: "#6b452c", wear: 0.8 }, { x: 0, y: -1.25, z: -0.14 });
    post.slab(1.36, 1.9, 0.14, 0.1, METAL, { x: 0, y: 0, z: -0.12 }).slab(1.1, 1.6, 0.06, 0.05, DARK, { x: 0, y: 0, z: -0.04 });
    post.cable([0.2, -0.75, 0], [0.1 - POST.dx * 0.08, 0.15 - POST.y, 2.1], 0.35, 0.04, { color: "#4d2c1b", wear: 0.6 }, 14);
    post.cable([-0.2, 0.3, 0], [0.15, -0.2, 0.02], 0.18, 0.02, RED, 8).cable([0.1, 0.4, 0], [-0.2, -0.3, 0.02], 0.14, 0.02, { color: "#35506b" }, 8);
    const still = new THREE.Mesh(post.build(), world);
    still.position.copy(this.at);
    this.pieces = SHARDS.map((points, n) => {
      const [mx, my] = MIDDLE[n];
      const shape = new THREE.Shape(points.map(([px, py]) => new THREE.Vector2((px - mx) * 0.985, (py - my) * 0.985)));
      return new THREE.Mesh(new Builder().extrude(shape, 0.12, CHINA, { z: 0 }).build(), world);
    });
    // the key, with the red band of the side that is on
    const key = new Builder().slab(0.6, 1.08, 0.24, 0.07, CHINA, { x: 0, y: 0, z: 0.05 }).slab(0.62, 0.03, 0.2, 0.01, EDGE, { x: 0, y: 0, z: 0.08 }).slab(0.34, 0.05, 0.04, 0.02, RED, { x: 0, y: 0.38, z: 0.17 });
    this.pieces.push(new THREE.Mesh(key.build(), world));
    const lines = new Builder();
    for (const s of SEAMS) for (let i = 1; i < s.length; i++) lines.cable([s[i - 1][0], s[i - 1][1], 0], [s[i][0], s[i][1], 0], 0, 0.016, DARK, 1);
    this.seams = new THREE.Mesh(lines.build(), new THREE.MeshBasicMaterial({ color: CRACK }));
    this.seams.position.copy(this.at).setZ(this.at.z + 0.15);
    this.glow = halo(air, "#ffb765", 4.4);
    this.glow.position.copy(this.at).setZ(this.at.z + 0.4);
    this.lamp.position.copy(this.at).setZ(this.at.z + 1.6);
    this.group.add(still, ...this.pieces, this.seams, this.glow);
    for (const m of [still, ...this.pieces]) m.layers.enable(CASTS);
  }

  draw(view: GameView, time: number, puffs: Puffs, still: boolean) {
    const { since } = view.bobby;
    const { bobby } = this.level;
    this.group.visible = Math.abs(view.gufi.x - bobby.x) < 40;
    if (!this.group.visible) return void (this.lamp.power = 0);
    const r = reunionOf(view.tokens.filter((t) => t.taken).length);
    this.pieces.forEach((m, n) => {
      const k = since < 0 ? 0 : flown(n, since, r.build);
      const [mx, my] = n < 3 ? MIDDLE[n] : [0, 0];
      const home = { x: this.at.x + mx, y: this.at.y + my, z: this.at.z + (n < 3 ? 0.05 : 0.16) };
      let from: { x: number; y: number; z: number; rx: number; rz: number };
      if (n === 3) from = { x: bobby.x + 1.42, y: bobby.y + 0.16, z: 0.95, rx: -1.35, rz: 0.4 };
      else {
        const who = act("draft-home", bobby, n, Math.max(0, since), null, view.gufi.x);
        m.visible = who.seen || k > 0;
        from = { x: who.x, y: who.y + who.hop + HELD[n] + 0.55, z: who.z + 0.1, rx: 0.1, rz: Math.sin(time * 6 + n) * 0.07 };
      }
      const e = k * k * (3 - 2 * k);
      m.position.set(mix(from.x, home.x, e), mix(from.y, home.y, e) + Math.sin(k * Math.PI) * 0.9, mix(from.z, home.z, e));
      m.rotation.set(from.rx * (1 - e), 0, from.rz * (1 - e) + Math.sin(k * Math.PI) * 0.5 + (still ? 0 : e * (1 - e) * 4));
      if (k >= 1 && !this.done[n] && !still) puffs.sparks(time, home.x, home.y, 7, 1.5);
      this.done[n] = k >= 1;
    });
    // whole: the cracks fill with light, then the key goes over
    const whole = since < 0 ? 0 : smooth(since, r.build + FIX_AT[2] + FIX_FLIES, r.build + FIX_AT[3] + 1);
    const lit = since < 0 ? 0 : smooth(since, r.relight - 0.12, r.relight + 0.25);
    this.seams.visible = since >= 0 && since > r.build + FIX_AT[1] + FIX_FLIES;
    this.seams.material.color.copy(CRACK).lerp(GOLD, whole * 0.6 + lit * 0.4);
    if (this.done[3]) this.pieces[3].rotation.x = 0.17 - lit * 0.34;
    const pulse = still ? 1 : 0.92 + Math.sin(time * 2.4) * 0.08;
    this.glow.visible = whole > 0;
    this.glow.material.uniforms.uGain.value = (whole * 0.12 + lit * 0.55) * pulse;
    this.lamp.power = (whole * 0.3 + lit * 2.1) * pulse;
  }

  dispose() {
    this.group.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
    this.seams.material.dispose();
    this.glow.material.dispose();
  }
}
