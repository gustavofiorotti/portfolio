import * as THREE from "three";
import type { GameView, LevelData } from "../core/types";
import { Builder } from "./builder";
import { extrasOf } from "./cast";
import { random } from "./random";

type Kind = "cursor-asleep" | "cursor-light" | "cursor-wind" | "cursor-flee" | "cursor-follow" | "cursor-home";
const KINDS: Kind[] = ["cursor-asleep", "cursor-light", "cursor-wind", "cursor-flee", "cursor-follow", "cursor-home"];
const MANY: Record<Kind, number> = { "cursor-asleep": 1, "cursor-light": 5, "cursor-wind": 4, "cursor-flee": 4, "cursor-follow": 1, "cursor-home": 9 };

type Cursor = { mesh: THREE.Mesh; kind: Kind; home: THREE.Vector3; at: THREE.Vector3; v: THREE.Vector3; seed: number; awake: boolean; since: number };

/** The page's arrow, small, with its point at the origin and up. */
function arrow(): THREE.BufferGeometry {
  const s = new THREE.Shape([[0, 0], [-0.11, -0.27], [-0.035, -0.235], [-0.03, -0.37], [0.03, -0.37], [0.035, -0.235], [0.11, -0.27]].map(([x, y]) => new THREE.Vector2(x, y)));
  const b = new Builder();
  b.add(new THREE.ExtrudeGeometry(s, { depth: 0.018, bevelEnabled: false }), { color: "#e4e0d4", glow: 0.16, wear: 0.2 });
  // both sides are seen: it flutters
  b.add(new THREE.ExtrudeGeometry(s, { depth: 0.018, bevelEnabled: false }).rotateY(Math.PI), { color: "#b9b5a9", glow: 0.1, wear: 0.2 });
  return b.build();
}

/**
 * Lost pointers that live down here like moths: they sleep in the dark, gather where there is light,
 * ride the warm air, and run from the blackout. None of them ever gets in his way.
 */
export class Cursors {
  readonly group = new THREE.Group();
  private readonly geometry = arrow();
  private readonly all: Cursor[] = [];
  private readonly want = new THREE.Vector3();

  constructor(level: LevelData, world: THREE.Material) {
    const rnd = random(505);
    for (const e of extrasOf(level, ...KINDS)) {
      const kind = e.kind as Kind;
      for (let i = 0; i < (e.count ?? MANY[kind]); i++) {
        const mesh = new THREE.Mesh(this.geometry, world);
        mesh.scale.setScalar(rnd.range(0.85, 1.25));
        const wide = kind === "cursor-asleep" ? 0.55 : 0;
        const home = new THREE.Vector3(e.x + i * wide, e.y, kind === "cursor-asleep" || kind === "cursor-follow" ? -0.9 : rnd.range(-2.2, -0.9));
        this.group.add(mesh);
        this.all.push({ mesh, kind, home, at: home.clone(), v: new THREE.Vector3(), seed: rnd() * 40, awake: false, since: 0 });
      }
    }
  }

  draw(next: GameView, watched: number, time: number, dt: number, cut: boolean, still: boolean) {
    const g = next.gufi;
    const step = Math.min(dt, 0.05);
    for (const c of this.all) {
      const near = Math.abs(c.home.x - watched);
      const busy = c.kind === "cursor-follow" && c.awake;
      // far away nobody sees them: they wait at home
      if (near > 26 && !busy) {
        c.mesh.visible = false;
        if (g.x < c.home.x) this.settle(c);
        continue;
      }
      if (cut && g.x < c.home.x) this.settle(c);
      c.since += step;
      c.mesh.visible = true;
      const t = time + c.seed;
      let flying = true;
      let pace = 3.2;
      const { want } = this;
      switch (c.kind) {
        case "cursor-asleep":
          if (!c.awake && near < 3) this.wake(c);
          flying = c.awake;
          // up and away, ahead of him and into the haze
          want.set(c.home.x + 3 + c.since * 4.5, c.home.y + 1.5 + c.since * 1.6, -2.5 - c.since);
          c.mesh.visible = !c.awake || c.since < 4;
          break;
        case "cursor-follow":
          if (!c.awake && near < 2.2) this.wake(c);
          flying = c.awake;
          want.set(g.x - g.facing * 0.9 + Math.sin(t * 0.9) * 0.35, g.y + 1.45 + Math.sin(t * 1.7) * 0.2, -0.4);
          break;
        case "cursor-wind": {
          const up = (t * 1.5) % 5.5;
          want.set(c.home.x + Math.sin(t * 2.1) * 0.5, c.home.y + up, c.home.z);
          if (up < 0.15) c.at.copy(want); // back under the grate
          pace = 8;
          break;
        }
        case "cursor-flee": {
          const from = next.dark ? next.dark.x : -Infinity;
          if (!c.awake && from > c.home.x - 13) this.wake(c);
          flying = c.awake;
          want.set(c.home.x + c.since * 6.2, c.home.y + 0.7 + Math.sin(t * 3) * 0.4, c.home.z);
          c.mesh.visible = !c.awake || c.since < 6;
          pace = 5;
          break;
        }
        default: {
          // round and round a light, each on its own uneven orbit
          const r = 0.55 + (c.seed % 1) * 0.7 + (c.kind === "cursor-home" ? 0.8 : 0);
          const shy = near < 1.5 && c.kind === "cursor-light" ? 1.5 : 1;
          want.set(c.home.x + Math.sin(t * 1.3) * r * shy + Math.sin(t * 3.1) * 0.16, c.home.y + Math.sin(t * 1.9 + 1) * r * 0.6 * shy + Math.cos(t * 2.7) * 0.12, c.home.z + Math.cos(t * 1.3) * 0.5);
        }
      }
      if (still) {
        flying = false;
        c.mesh.visible = !c.awake || c.kind === "cursor-follow";
      }
      if (flying) {
        c.v.addScaledVector(want.sub(c.at), pace * pace * step).multiplyScalar(Math.exp(-pace * 1.5 * step));
        c.at.addScaledVector(c.v, step);
        const away = Math.atan2(-c.v.x, Math.abs(c.v.y) + 0.6);
        // wings: it beats about its own length
        c.mesh.rotation.set(0, Math.sin(t * 21) * 1.05, away);
        c.mesh.position.copy(c.at);
      } else {
        // asleep: leaning on its tail, barely breathing
        c.mesh.position.copy(c.home).setY(c.home.y + 0.37);
        c.mesh.rotation.set(0.15, 0.3, 0.32 + Math.sin(t * 0.8) * 0.03);
      }
    }
  }

  private wake(c: Cursor) {
    c.awake = true;
    c.since = 0;
    c.at.copy(c.home).setY(c.home.y + 0.37);
    c.v.set(0, 2.4, 0);
  }

  private settle(c: Cursor) {
    c.awake = false;
    c.since = 0;
    c.at.copy(c.home);
    c.v.set(0, 0, 0);
  }

  dispose() {
    this.geometry.dispose();
  }
}
