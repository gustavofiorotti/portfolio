import * as THREE from "three";
import type { Door, GameView, LevelData } from "../core/types";
import type { AirUniforms } from "./air";
import { Builder } from "./builder";
import { extrasOf } from "./cast";
import { Character } from "./character";
import { blink, moveFace, newFace, type Face } from "./face";
import { SEWN } from "./scenery/keepsakes";
import { worldMaterial } from "./world-material";

/**
 * The drafts: earlier versions of Bobby, never used, that he looks after in secret. They are only seen at the back,
 * in what little light there is. First they run from Gufi, then they peek, then one of them helps.
 */
type Kind = "draft-flee" | "draft-cross" | "draft-peek" | "draft-help" | "draft-run" | "draft-home" | "draft-below" | "draft-sewn";
const CREAM = 0, GREY = 1, TINY = 2;
const WHO: Record<Kind, number[]> = { "draft-flee": [CREAM], "draft-cross": [TINY], "draft-peek": [GREY], "draft-help": [GREY], "draft-run": [GREY, CREAM, TINY], "draft-home": [TINY, CREAM, GREY], "draft-below": [GREY], "draft-sewn": [CREAM] };
/** How close Gufi is when each scene begins. */
const REACH: Record<Kind, number> = { "draft-flee": 4.5, "draft-cross": 7, "draft-peek": 9, "draft-help": 4.7, "draft-run": 6, "draft-home": 9, "draft-below": 6, "draft-sewn": 7 };

/** Those already standing there before anything happens: nobody comes out of nowhere. */
const WAITING: readonly Kind[] = ["draft-flee", "draft-run", "draft-sewn"];

/** The strip they live on, behind the path, and where they drop out of sight past its far edge. */
const Z = -3.3;
const BEYOND = -7.5;

export type Spot = { x: number; y: number; z: number; yaw: number; hop: number; mood: "calm" | "scared" | "happy"; seen: boolean };
const smooth = (a: number, b: number, t: number) => THREE.MathUtils.smoothstep(t, a, b);

/** The button the helper opens the door with: when he comes down on it, and how far it sinks. */
const BUTTON = { lands: 1.4, top: 0.24, sinks: 0.14, r: 0.5 };
/** How far down the button is, 0..1. */
export const pressed = (t: number) => smooth(BUTTON.lands, BUTTON.lands + 0.08, t);

/** Where each one sits by Bobby, from him, and how far from the wall: all on this side of the wire and of the empty bags. */
const TABLE = [{ x: -2.55, z: -0.9 }, { x: -3.5, z: -1.4 }, { x: -4.9, z: -1.4 }];
/** They come walking from out of sight, along the way Gufi came. */
const FROM = -10, PACE = 3.3;

/** Up from behind the far edge (`k` 0) to the strip (1), in one leap. */
const climb = (k: number, floor: number) => ({ y: floor - 2.4 * (1 - k) * (1 - k) + Math.sin(Math.PI * k) * 0.9, z: BEYOND + (Z - BEYOND) * k });

/**
 * Where one of them is, `t` seconds into its scene. `n`: its turn among those in the scene.
 * `away`: seconds since Gufi was done with it, or null.
 */
export function act(kind: Kind, at: { x: number; y: number }, n: number, t: number, away: number | null, gufiX: number): Spot {
  const s: Spot = { x: at.x, y: at.y, z: Z, yaw: 0, hop: 0, mood: "calm", seen: true };
  const look = Math.max(-0.9, Math.min(0.9, (gufiX - at.x) * 0.25));
  /** Runs right from `from`, then leaps off the back. */
  const run = (from: number, clock: number, lasts: number, speed: number) => {
    const c = Math.max(0, clock);
    const k = 1 - smooth(lasts, lasts + 0.7, c);
    s.x = from + c * speed;
    s.hop = c > 0 ? Math.abs(Math.sin(c * 11)) * 0.3 : 0;
    s.yaw = 1.05;
    if (k < 1) Object.assign(s, climb(k, at.y), { hop: 0 });
    s.seen = k > 0.01;
  };
  switch (kind) {
    case "draft-flee":
      // caught in the open: a jump, a look, and gone
      s.yaw = look;
      s.mood = t > 0 ? "scared" : "calm";
      if (t < 0.75) s.hop = Math.sin(Math.min(1, t / 0.35) * Math.PI) * 0.5;
      else run(at.x, t - 0.75, 0.7, 5);
      break;
    case "draft-cross": {
      const k = smooth(0, 0.7, t) * (1 - smooth(4.1, 4.8, t));
      Object.assign(s, climb(k, at.y));
      s.x = at.x + 4 - t * 1.7;
      s.yaw = t > 2 && t < 2.7 ? 0 : -1.05; // one glance, without stopping
      s.hop = k > 0.99 ? Math.abs(Math.sin(t * 9)) * 0.22 : 0;
      s.seen = k > 0.01;
      break;
    }
    case "draft-peek": {
      // only its eyes over the edge; too close, and it ducks
      const up = smooth(0.2, 1.1, t) * (away === null ? 1 : 1 - smooth(0, 0.25, away));
      s.y = at.y - 1.5 + up * 0.95;
      s.z = BEYOND + 0.6;
      s.yaw = look;
      s.seen = up > 0.02;
      break;
    }
    case "draft-below": {
      // up out of the hole, over the lower edge of the picture, as Gufi does at the end of the page
      const up = smooth(0.1, 0.9, t) * (away === null ? 1 : 1 - smooth(0, 0.22, away));
      s.y = at.y - 5.2 + up * 1.45;
      s.z = -2.1;
      s.yaw = look * 0.5;
      s.seen = up > 0.02;
      break;
    }
    case "draft-sewn":
      // it was mended a moment ago, and sits where it was left
      s.z = SEWN.z;
      s.yaw = look * 0.5;
      s.mood = t > 0.6 ? "happy" : "calm";
      break;
    case "draft-help": {
      const k = smooth(0, 0.7, t) * (away === null ? 1 : 1 - smooth(1.2, 1.9, away));
      Object.assign(s, climb(k, at.y));
      // it comes up beside the button, then jumps on it with all its weight, and stays there
      const over = Math.max(0, Math.min(1, (t - 0.8) / (BUTTON.lands - 0.8)));
      s.x = at.x + 1.3 * (1 - over);
      if (k > 0.99) s.y = at.y + over * BUTTON.top - pressed(t) * BUTTON.sinks;
      s.hop = Math.sin(Math.PI * over) * 0.7;
      s.yaw = look;
      s.mood = away !== null ? "happy" : "calm";
      s.seen = k > 0.01;
      break;
    }
    case "draft-run":
      run(at.x - n * 1.5, t - n * 0.12, 1.9 + n * 0.1, 5.2 - n * 0.25);
      s.mood = t > 0 ? "scared" : "calm";
      if (t <= 0) s.yaw = look;
      break;
    case "draft-home": {
      // one after another, each to its place at the table
      const c = t - 0.4 - n * 0.8;
      const lasts = (TABLE[n].x - FROM) / PACE;
      const k = Math.max(0, Math.min(1, c / lasts));
      s.x = at.x + FROM + (TABLE[n].x - FROM) * (1 - (1 - k) ** 1.4);
      s.z = TABLE[n].z;
      s.hop = c > 0 ? Math.abs(Math.sin(c * 6 + n)) * (k < 1 ? 0.24 : 0.07) : 0;
      s.yaw = k < 1 ? 1.05 : 0.7;
      s.mood = k >= 1 ? "happy" : "calm";
      s.seen = c > 0;
    }
  }
  return s;
}

type Scene = { x: number; y: number; kind: Kind; /** The door it opens, for who helps. */ door: number; button: THREE.Object3D | null; who: number[]; /** He is through past here. */ past: number; t: number | null; away: number | null };

export class Drafts {
  readonly group = new THREE.Group();
  private readonly who: Character[] = [];
  private readonly faces: Face[] = [];
  private readonly yaws: number[] = [];
  private readonly scenes: Scene[];
  private readonly things: THREE.Mesh[] = [];

  constructor(level: LevelData, air: AirUniforms, strands: number, light = false) {
    this.scenes = extrasOf(level, "draft-flee", "draft-cross", "draft-peek", "draft-help", "draft-run", "draft-home", "draft-below", "draft-sewn").map(({ x, y, kind }) => {
      const door = kind === "draft-help" ? level.doors.findIndex((d) => d.opensNear !== undefined && Math.abs(d.x - x) < 8) : -1;
      const way = level.doors[door];
      return { x, y, kind, door, button: way ? this.button(x, y, way, air) : null, who: WHO[kind], past: way ? way.x + way.w + 0.6 : x, t: null, away: null };
    });
    if (!this.scenes.length) return;
    // `fur`: the first of them had the old coat, few tufts and thick ones
    const looks = [
      { color: "#9c7f69", height: 1.15, seed: 31, fur: 0.4 },
      { color: "#625651", height: 1.3, seed: 47, fur: 1 },
      { color: "#94634b", height: 0.55, seed: 59, fur: 0.55 },
    ];
    for (const [i, { fur, ...l }] of looks.entries()) {
      const c = new Character(air, { ...l, eyes: "#d8d2c2", eyeGlow: 0.35, strands: Math.round(strands * fur), fill: 0.05, bends: light ? 2 : undefined });
      if (i === GREY) c.gaze.children[1].visible = false; // it was never given the other
      c.group.visible = false;
      this.who.push(c);
      this.faces.push(newFace());
      this.yaws.push(0);
      this.group.add(c.group);
    }
  }

  /** A big button on the floor with its wire up to the door. Returns the part that sinks. */
  private button(x: number, y: number, door: Door, air: AirUniforms) {
    const material = worldMaterial(air, 6);
    const base = new Builder()
      .cylinder(BUTTON.r + 0.16, 0.1, { color: "#34383c", shine: 0.6, wear: 0.8 }, { x, y: y + 0.05, z: Z }, BUTTON.r + 0.1, 28)
      .cable([x - BUTTON.r, y + 0.06, Z], [door.x + door.w / 2, y + 0.06, -1.6], 0, 0.045, { color: "#4d2c1b", wear: 0.6 })
      .cable([door.x + door.w / 2, y + 0.06, -1.6], [door.x + door.w / 2, y + door.h, -1.4], 0, 0.045, { color: "#4d2c1b", wear: 0.6 });
    const cap = new Builder().cylinder(BUTTON.r, 0.2, { color: "#c4472f", glow: 0.55, shine: 0.7, wear: 0.4 }, { y: BUTTON.top - 0.1 }, BUTTON.r * 0.92, 28);
    const [still, moves] = [base, cap].map((b) => new THREE.Mesh(b.build(), material));
    moves.position.set(x, y, Z);
    this.things.push(still, moves);
    this.group.add(still, moves);
    return moves;
  }

  draw(next: GameView, time: number, dt: number, cut: boolean, still: boolean) {
    const g = next.gufi;
    for (const c of this.who) c.group.visible = false;
    for (const s of this.scenes) {
      // sent back before it: the scene is still to come
      if (cut && s.t !== null && s.t < 12) s.t = s.away = null;
      const far = Math.abs(g.x - s.x);
      const ready =
        s.kind === "draft-home" ? next.bobby.since >= 0
        : s.kind === "draft-run" ? next.dark !== null && far < 14
        : Math.abs(g.y - s.y) < 6 && far < REACH[s.kind];
      if (s.t === null && ready && !g.dead) s.t = 0;
      if (s.t === null && !WAITING.includes(s.kind)) {
        if (s.button) s.button.position.y = s.y;
        continue;
      }
      if (s.t !== null) s.t += dt;
      // he walked off before the door opened: it waits beside the button for him to come back
      if (s.door >= 0 && next.doors[s.door].open === 0 && far > REACH[s.kind] && s.t !== null) s.t = Math.min(s.t, 0.8);
      if (s.button) s.button.position.y = s.y - pressed(still ? 60 : s.t!) * BUTTON.sinks;
      const done = s.kind === "draft-peek" || s.kind === "draft-below" ? Math.abs(g.x - s.x) < 2.4 : s.kind === "draft-help" && g.x > s.past;
      if (s.away !== null) s.away += dt;
      else if (done) s.away = 0;
      if (far > 24) continue;
      // no running about with reduced motion: those who stay are simply there
      if (still && (s.kind === "draft-flee" || s.kind === "draft-cross" || s.kind === "draft-run")) continue;
      s.who.forEach((id, n) => {
        const p = act(s.kind, s, n, still ? 60 : (s.t ?? 0), still ? null : s.away, g.x);
        if (!p.seen) return;
        const c = this.who[id];
        this.yaws[id] += (p.yaw - this.yaws[id]) * (1 - Math.exp(-10 * dt));
        // the party: they jump as high as Bobby is glad
        const hop = still ? 0 : p.hop * (s.kind === "draft-home" && next.ending > 0 ? 1.5 + next.bobby.joy * 4 : 1);
        c.pose(p.x, p.y, hop, 0.96 + hop * 0.22, this.yaws[id], p.yaw * (hop > 0 ? 0.12 : 0), 0, -hop);
        c.group.position.z = p.z;
        moveFace(this.faces[id], p.mood, dt);
        c.face(this.faces[id], still ? 1 : blink(time, 9 + id));
        c.group.visible = true;
      });
    }
  }

  dispose() {
    for (const c of this.who) c.dispose();
    for (const m of this.things) {
      m.geometry.dispose();
      (m.material as THREE.Material).dispose();
    }
  }
}
