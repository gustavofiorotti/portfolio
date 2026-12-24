import * as THREE from "three";
import type { GameView, LevelData } from "../core/types";
import type { AirUniforms } from "./air";
import { extrasOf } from "./cast";
import { Character } from "./character";
import { blink, moveFace, newFace, type Face } from "./face";

/**
 * The drafts: earlier versions of Bobby, never used, that he looks after in secret. They are only seen at the back,
 * in what little light there is. First they run from Gufi, then they peek, then one of them helps.
 */
type Kind = "draft-flee" | "draft-cross" | "draft-peek" | "draft-help" | "draft-run" | "draft-home";
const CREAM = 0, GREY = 1, TINY = 2;
const WHO: Record<Kind, number[]> = { "draft-flee": [CREAM], "draft-cross": [TINY], "draft-peek": [GREY], "draft-help": [GREY], "draft-run": [GREY, CREAM, TINY], "draft-home": [CREAM, TINY, GREY] };
/** How close Gufi is when each scene begins. */
const REACH: Record<Kind, number> = { "draft-flee": 4.5, "draft-cross": 7, "draft-peek": 9, "draft-help": 4.2, "draft-run": 6, "draft-home": 9 };

/** The strip they live on, behind the path, and where they drop out of sight past its far edge. */
const Z = -3.3;
const BEYOND = -7.5;

export type Spot = { x: number; y: number; z: number; yaw: number; hop: number; mood: "calm" | "scared" | "happy"; seen: boolean };
const smooth = (a: number, b: number, t: number) => THREE.MathUtils.smoothstep(t, a, b);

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
      s.mood = "scared";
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
    case "draft-help": {
      const k = smooth(0, 0.8, t) * (away === null ? 1 : 1 - smooth(1.2, 1.9, away));
      Object.assign(s, climb(k, at.y));
      // two jumps on the plate, and it stays there
      s.hop = k > 0.99 && t < 2 ? Math.abs(Math.sin((t - 0.8) * 5.2)) * 0.45 * (t < 0.8 + (2 * Math.PI) / 5.2 ? 1 : 0) : 0;
      s.yaw = look;
      s.mood = away !== null ? "happy" : "calm";
      s.seen = k > 0.01;
      break;
    }
    case "draft-run":
      run(at.x - n * 1.5, t - n * 0.12, 1.9 + n * 0.1, 5.2 - n * 0.25);
      s.mood = "scared";
      break;
    case "draft-home": {
      // one after another, each to its place at the table
      const c = t - 0.8 - n * 1.1;
      const k = smooth(0, 0.9, c);
      Object.assign(s, climb(k, at.y));
      s.x = at.x + [-2.9, 2.5, -4.1][n];
      if (k >= 1) s.z = Z + smooth(0.9, 2, c) * 1.6;
      s.hop = c > 0.9 ? Math.abs(Math.sin(c * 6 + n)) * (c < 2 ? 0.3 : 0.07) : 0;
      s.yaw = n === 1 ? -0.7 : 0.7;
      s.mood = c > 2 ? "happy" : "calm";
      s.seen = c > 0;
    }
  }
  return s;
}

type Scene = { x: number; y: number; kind: Kind; who: number[]; /** He is through past here. */ past: number; t: number | null; away: number | null };

export class Drafts {
  readonly group = new THREE.Group();
  private readonly who: Character[] = [];
  private readonly faces: Face[] = [];
  private readonly yaws: number[] = [];
  private readonly scenes: Scene[];

  constructor(level: LevelData, air: AirUniforms, strands: number, light = false) {
    this.scenes = extrasOf(level, "draft-flee", "draft-cross", "draft-peek", "draft-help", "draft-run", "draft-home").map(({ x, y, kind }) => {
      const way = kind === "draft-help" ? level.doors.find((d) => d.opensNear !== undefined && Math.abs(d.x - x) < 8) : undefined;
      return { x, y, kind, who: WHO[kind], past: way ? way.x + way.w + 0.6 : x, t: null, away: null };
    });
    if (!this.scenes.length) return;
    const looks = [
      { color: "#9c7f69", height: 1.15, seed: 31 },
      { color: "#625651", height: 1.3, seed: 47 },
      { color: "#94634b", height: 0.55, seed: 59 },
    ];
    for (const [i, l] of looks.entries()) {
      const c = new Character(air, { ...l, eyes: "#d8d2c2", eyeGlow: 0.35, strands, fill: 0.05, bends: light ? 2 : undefined });
      if (i === GREY) c.gaze.children[1].visible = false; // it was never given the other
      c.group.visible = false;
      this.who.push(c);
      this.faces.push(newFace());
      this.yaws.push(0);
      this.group.add(c.group);
    }
  }

  draw(next: GameView, time: number, dt: number, cut: boolean, still: boolean) {
    const g = next.gufi;
    for (const c of this.who) c.group.visible = false;
    for (const s of this.scenes) {
      // sent back before it: the scene is still to come
      if (cut && s.t !== null && s.t < 12) s.t = s.away = null;
      const ready = s.kind === "draft-home" ? next.bobby.mood !== "sad" : Math.abs(g.y - s.y) < 6 && Math.abs(g.x - s.x) < REACH[s.kind];
      if (s.t === null) {
        if (!ready || g.dead) continue;
        s.t = 0;
      }
      s.t += dt;
      const done = s.kind === "draft-peek" ? Math.abs(g.x - s.x) < 2.4 : s.kind === "draft-help" && g.x > s.past;
      if (s.away !== null) s.away += dt;
      else if (done) s.away = 0;
      if (Math.abs(g.x - s.x) > 24) continue;
      // no running about with reduced motion: those who stay are simply there
      if (still && (s.kind === "draft-flee" || s.kind === "draft-cross" || s.kind === "draft-run")) continue;
      s.who.forEach((id, n) => {
        const p = act(s.kind, s, n, still ? 60 : s.t!, still ? null : s.away, g.x);
        if (!p.seen) return;
        const c = this.who[id];
        this.yaws[id] += (p.yaw - this.yaws[id]) * (1 - Math.exp(-10 * dt));
        const hop = still ? 0 : p.hop;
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
  }
}
