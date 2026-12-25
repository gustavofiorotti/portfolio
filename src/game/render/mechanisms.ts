import * as THREE from "three";
import type { GameView, LevelData } from "../core/types";
import { AIR, type AirUniforms } from "./air";
import { Builder, type Paint } from "./builder";
import { Pane } from "./glass";
import { Rebirth } from "./rebirth";
import { Splinters } from "./splinters";
import { plated } from "./scenery/panels";
import type { Puffs } from "./particles";
import { halo } from "./props";
import { random } from "./random";
import { CASTS } from "./shadow";
import { ease, pull, spring } from "./spring";

const STEEL: Paint = { color: "#34383c", shine: 0.6, wear: 0.8 };
const DARK: Paint = { color: "#15171a", wear: 0.5 };
const BRASS: Paint = { color: "#8a6a3a", shine: 0.9, wear: 0.7 };

const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

/** The dock's thick glass, cracked across, with an icon still sunk in it. */
function glassTop(b: Builder, w: number, h: number) {
  const GLASS: Paint = { color: "#7fa6aa", shine: 1, glow: 0.1, wear: 0.05 };
  const LINE: Paint = { color: "#dcf0ee", glow: 0.55, wear: 0 };
  b.slab(w - 0.03, h, 2.3, 0.1, GLASS, { x: w / 2, y: h / 2, z: -0.35 });
  b.slab(0.5, 0.05, 0.5, 0.02, { color: "#c4472f", glow: 0.2, wear: 0.2 }, { x: w * 0.28, y: h, z: -0.2, ry: 0.2 });
  // one star of cracks on top, and what shows of it on the edge we see
  for (let i = 0; i < 7; i++) {
    const a = i * 0.92 + 0.2, long = 0.35 + ((i * 7) % 4) * 0.14;
    b.slab(long, 0.012, 0.025, 0.004, LINE, { x: w * 0.62 + (Math.cos(a) * long) / 2, y: h + 0.004, z: -0.25 + (Math.sin(a) * long) / 2, ry: -a });
  }
  for (const [x, tilt] of [[0.42, 0.5], [0.6, -0.25], [0.68, 0.35], [0.85, -0.6]]) b.slab(0.02, h * 0.95, 0.02, 0.004, LINE, { x: w * x, y: h / 2, z: 0.81, rz: tilt });
  b.slab(w - 0.1, 0.02, 0.02, 0.008, LINE, { x: w / 2, y: h - 0.02, z: 0.81 });
}

/** Glass nobody breaks by standing on it: whole, twice as deep, in a steel frame bolted at its corners. */
function thickTop(b: Builder, w: number, h: number) {
  const STEEL: Paint = { color: "#3a484b", shine: 0.7, wear: 0.6 };
  b.slab(w - 0.2, h + 0.3, 2.2, 0.06, { color: "#2f6f7c", shine: 1, glow: 0.32, wear: 0.05 }, { x: w / 2, y: h / 2 - 0.15, z: -0.35 });
  b.slab(w - 0.24, 0.03, 0.02, 0.008, { color: "#dcf0ee", glow: 0.55, wear: 0 }, { x: w / 2, y: h - 0.02, z: 0.77 });
  for (const e of [0.07, w - 0.07]) {
    b.block(e - 0.07, -0.34, -0.35, 0.14, h + 0.35, 2.34, STEEL);
    b.cylinder(0.05, 0.05, { color: "#a3937c", shine: 0.8, wear: 0.4 }, { x: e, y: 0, z: 0.84, rx: Math.PI / 2 }, 0.05, 10);
  }
}

/** A floor tile cracked through and held by nothing: it trembles, sheds dust, and drops. Glass bursts instead (glass.ts). */
export class Crumbles {
  readonly group = new THREE.Group();
  private readonly items;
  private readonly splinters: Splinters;
  constructor(private readonly level: LevelData, world: THREE.Material) {
    this.splinters = new Splinters(level, world);
    this.group.add(this.splinters.group);
    this.items = level.crumbles.map((c, n) => {
      const rnd = random(300 + n * 17);
      const b = new Builder();
      // shards of one plate, with the gaps between them showing from the front and from above
      const count = Math.max(3, Math.round(c.w / 0.42));
      let x = 0;
      for (let i = 0; i < count && !c.look; i++) {
        const w = i === count - 1 ? c.w - x : (c.w / count) * rnd.range(0.78, 1.18);
        const deep = Math.max(c.h, 0.16) * rnd.range(0.7, 1.25);
        b.block(x + 0.018, c.h - deep, rnd.range(-0.5, -0.3), w - 0.036, deep, rnd.range(1.9, 2.5), { color: rnd.pick(["#8b8174", "#9a8f80", "#7c7469"]), wear: 1 }, );
        x += w;
      }
      if (c.thick) thickTop(b, c.w, c.h);
      else if (c.look === "glass") glassTop(b, c.w, c.h);
      // two bent rods are all that holds it
      for (const e of [0.12, c.w - 0.12]) b.cable([e, c.h - 0.1, -1.1], [e + (e < 1 ? -0.5 : 0.5), c.h - 0.02, -1.5], 0.1, 0.025, DARK, 6);
      const mesh = new THREE.Mesh(b.build(), world);
      mesh.layers.enable(CASTS);
      this.group.add(mesh);
      const pane = c.look === "glass" ? new Pane(c, level, world, 700 + n * 13) : null;
      if (pane) this.group.add(pane.group);
      return { mesh, pane, broken: null as boolean | null, back: new Rebirth(), x: c.x, y: c.y, w: c.w, h: c.h, dust: 0, tilt: rnd.range(0.12, 0.3) * (rnd() > 0.5 ? 1 : -1) };
    });
  }
  draw(prev: GameView, next: GameView, alpha: number, cut: boolean, time: number, dt: number, puffs: Puffs, still: boolean) {
    this.items.forEach((it, i) => {
      const b = next.crumbles[i];
      if (!b) return;
      const a = cut ? b : (prev.crumbles[i] ?? b);
      const now = b.broken && it.broken === false && !cut;
      it.broken = b.broken;
      if (now && !it.pane && !still) puffs.dust(time, it.x + it.w / 2, it.y + it.h / 2, 0.9);
      if (it.pane) {
        it.pane.draw(b.broken, now && !still, b.butted, time, dt, puffs);
        it.mesh.visible = !b.broken;
      } else {
        // trodden on, it drops as it is; from below, nothing whole is left to fall
        it.mesh.visible = !(b.broken && b.butted);
        if (now && b.butted && !still) this.splinters.burst(i, this.level.crumbles[i], next.gufi.x);
      }
      // back in its place it does not travel up: it grows in there again
      if (b.y > a.y + 0.5) it.back.begin();
      const y = b.y > a.y ? b.y : lerp(a.y, b.y, alpha);
      const fallen = Math.abs(it.y - y);
      const shake = b.shaking && !still ? Math.sin(time * 71) * 0.022 : 0;
      it.mesh.position.set(it.x + shake, y + (b.shaking ? -0.03 + shake * 0.5 : 0), 0);
      it.mesh.rotation.z = Math.min(1, fallen * 0.3) * it.tilt + shake * 0.35;
      it.back.apply(it.mesh, { x: it.w / 2, y: it.h / 2 }, dt, still);
      if (b.shaking && time > it.dust) {
        it.dust = time + 0.07;
        puffs.dust(time, it.x + ((time * 7.3) % 1) * it.w, it.y - 0.15, 0.12);
      }
    });
    this.splinters.draw((i) => !next.crumbles[i]?.broken, cut, dt);
  }
  dispose() {
    this.splinters.dispose();
    for (const it of this.items) {
      it.mesh.geometry.dispose();
      it.pane?.dispose();
    }
  }
}

const wireVertex = /* glsl */ `
  attribute float aAlong; // 0 at the plate, 1 at the door
  varying float vAlong;
  varying vec3 vN;
  void main() {
    vAlong = aAlong;
    vN = mat3(modelMatrix) * normal;
    gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0);
  }`;
const wireFragment = /* glsl */ `
  #define STEPS 1
  ${AIR}
  uniform float uCharge;
  varying float vAlong;
  varying vec3 vN;
  void main() {
    // the current runs from the plate to the door, one bulb after another
    float on = step(vAlong, uCharge + 0.001) * step(0.002, uCharge);
    float head = exp(-abs(vAlong - uCharge) * 26.0) * step(0.01, uCharge) * step(uCharge, 0.99);
    vec3 cold = vec3(0.16, 0.12, 0.09) * (0.6 + 0.4 * vN.y);
    gl_FragColor = finish(mix(cold, vec3(2.6, 1.35, 0.42), on) + vec3(1.6, 1.2, 0.8) * head, 1.0);
  }`;

const BULB = 0.7; // meters between bulbs

/**
 * A plate on the floor and the shutter it lifts. A string of bulbs goes up from the plate and along
 * to the door: standing on the plate lights them one by one until the door moves, so the link needs
 * no words.
 */
export class Doors {
  readonly group = new THREE.Group();
  readonly lamps: { position: THREE.Vector3; power: number }[] = [];
  private readonly doors;
  private readonly plates;
  private readonly junk: { dispose(): void }[] = [];

  constructor(level: LevelData, world: THREE.Material, air: AirUniforms) {
    this.doors = level.doors.flatMap((d, at) => {
      if (d.shutsPast !== undefined) return []; // steel, and to the ceiling: gate.ts
      const b = new Builder();
      const slats = Math.max(4, Math.round(d.h / 0.32));
      for (let i = 0; i < slats; i++) b.slab(d.w, d.h / slats - 0.025, 2.5, 0.04, { color: i % 2 ? "#6b7276" : "#5c6367", shine: 0.6, wear: 0.9 }, { x: d.w / 2, y: (i + 0.5) * (d.h / slats), z: -0.35 });
      b.block(-0.03, 0, -0.35, d.w + 0.06, 0.12, 2.6, BRASS);
      const leaf = new THREE.Mesh(b.build(), world);
      leaf.layers.enable(CASTS);
      leaf.position.set(d.x, d.y, 0);

      // the frame it slides into: posts behind the path, a housing above
      const top = d.y + d.h;
      const f = new Builder();
      f.block(d.x - 0.22, d.y, -1.85, d.w + 0.44, d.sinks ? d.h : d.h * 2 + 0.3, 0.3, STEEL);
      // one that goes down leaves nothing over the floor above
      if (!d.sinks) {
        f.block(d.x - 0.16, top + 0.02, 1.02, d.w + 0.32, d.h + 0.28, 0.12, DARK);
        plated(f, { x: d.x - 0.16, y: top + 0.2, w: d.w + 0.32, h: d.h + 0.1 }, 1.08, random(Math.round(d.x) + 5));
        f.block(d.x - 0.3, top, -0.4, d.w + 0.6, 0.2, 3.1, STEEL);
        f.block(d.x - 0.32, top + 0.17, -0.4, d.w + 0.64, 0.05, 3.14, BRASS);
        f.block(d.x - 0.24, top + d.h + 0.26, -0.4, d.w + 0.48, 0.1, 3.1, BRASS);
      }
      const frame = new THREE.Mesh(f.build(), world);
      frame.layers.enable(CASTS);
      this.group.add(leaf, frame);
      this.junk.push(leaf.geometry, frame.geometry);
      return [{ at, leaf, y: d.y, h: d.sinks ? -d.h : d.h, knock: spring(0), was: 0 }];
    });

    this.plates = level.plates.map((p) => {
      const at = level.doors.findIndex((d) => d.id === p.door);
      const fan = level.fans.find((f) => f.plate === p.id);
      // a wind is worked from the post beside its grate
      const lift = level.lifts.find((l) => l.plate === p.id);
      const d = level.doors[at] ?? (lift && { x: lift.x + lift.w / 2, y: lift.y, w: 0, h: 2.6, sinks: false }) ?? (fan && { x: fan.x - 0.35, y: fan.y, w: 0, h: 0.9, sinks: false });
      const b = new Builder();
      b.slab(p.w, 1.9, 0.1, 0.12, { color: "#b98b45", shine: 0.7, wear: 0.6 }, { x: 0, y: 0.05, z: -0.1, rx: -Math.PI / 2 });
      for (let i = -1; i <= 1; i++) b.block(-p.w * 0.36, 0.1, i * 0.5 - 0.1, p.w * 0.72, 0.015, 0.09, DARK);
      // one that comes back by itself stands up on a spring, to be seen rising
      const tall = p.holds ? 0.2 : 0.075;
      if (p.holds) for (const x of [-0.36, 0.36]) for (const z of [-0.7, 0.5]) for (let i = 0; i < 4; i++) b.add(new THREE.TorusGeometry(0.09, 0.018, 5, 12), DARK, { x: x * p.w, y: 0.02 - i * 0.05, z, rx: Math.PI / 2 });
      const plate = new THREE.Mesh(b.build(), world);
      plate.position.set(p.x + p.w / 2, p.y, 0);
      const rim = new Builder();
      rim.slab(p.w + 0.22, 2.15, 0.05, 0.14, DARK, { x: p.x + p.w / 2, y: p.y + 0.02, z: -0.1, rx: -Math.PI / 2 });
      const well = new THREE.Mesh(rim.build(), world);
      const hint = halo(air, "#ffcf80", p.w * 1.15);
      // on the floor, over the plate itself: facing us it would hang in front of whoever stands there
      lieDown(hint, p.x + p.w / 2, p.y + 0.13);
      this.group.add(plate, well, hint);
      this.junk.push(hint.geometry, hint.material);
      this.junk.push(plate.geometry, well.geometry);
      if (!d) return { plate, hint, near: 0, x: p.x + p.w / 2, y: p.y, sink: 0, tall, door: -1, charge: 0, wire: null, glow: null };

      const head = d.y + d.h + (d.sinks ? -0.6 : 0.4);
      const wire = this.string(p.x + p.w / 2, p.y, d.x + d.w / 2, head, air);
      const glow = halo(air, "#ffb050", 1);
      const boxed = level.doors[at] !== undefined && !d.sinks;
      if (boxed) {
        // a real lamp, screwed on the housing: the light has something to come from
        const lamp = new Builder().slab(0.3, 0.2, 0.08, 0.04, DARK, { x: 0, y: 0, z: 0 }).add(new THREE.SphereGeometry(0.075, 12, 8), { color: "#ffcf8a", glow: 0.5, shine: 0.6, wear: 0 }, { z: 0.05 });
        const mesh = new THREE.Mesh(lamp.build(), world);
        mesh.position.set(d.x + d.w / 2, head + 0.15, 1.14);
        glow.position.set(d.x + d.w / 2, head + 0.15, 1.24);
        glow.scale.setScalar(0.5);
        this.junk.push(mesh.geometry);
        this.group.add(mesh);
        this.lamps.push({ position: new THREE.Vector3(d.x + d.w / 2, head, 1.5), power: 0 });
      } else {
        // the light is in the button itself, under whoever presses it; the far bulb keeps its own at the back
        lieDown(glow, p.x + p.w / 2, p.y + 0.06, p.w * 1.3);
        this.lamps.push({ position: new THREE.Vector3(p.x + p.w / 2, p.y + 0.5, 0.9), power: 0 });
      }
      this.group.add(wire, glow);
      this.junk.push(glow.geometry, glow.material);
      return { plate, hint, near: 0, x: p.x + p.w / 2, y: p.y, sink: 0, tall, door: 0, charge: 0, wire, glow };
    });
  }

  /** Bulbs on a cable: up a post beside the plate, then across to the top of the door. */
  private string(x0: number, y0: number, x1: number, y1: number, air: AirUniforms) {
    const z = -1.45;
    const high = Math.max(y0 + 2.9, y1);
    const path: [number, number][] = [[x0, y0 + 0.12], [x0, high], [x1, high], [x1, y1]];
    const spans = path.slice(1).map((p, i) => Math.hypot(p[0] - path[i][0], p[1] - path[i][1]));
    const total = spans.reduce((a, b) => a + b, 0);
    const at = (s: number): [number, number] => {
      let i = 0;
      while (i < spans.length - 1 && s > spans[i]) s -= spans[i++];
      const k = spans[i] ? Math.min(1, s / spans[i]) : 0;
      return [lerp(path[i][0], path[i + 1][0], k), lerp(path[i][1], path[i + 1][1], k)];
    };
    const parts: THREE.BufferGeometry[] = [];
    const tag = (g: THREE.BufferGeometry, x: number, y: number, along: number) => {
      g.translate(x, y, z);
      g.deleteAttribute("uv");
      g.setAttribute("aAlong", new THREE.Float32BufferAttribute(new Array(g.attributes.position.count).fill(along), 1));
      parts.push(g.index ? g.toNonIndexed() : g);
    };
    const n = Math.max(3, Math.round(total / BULB));
    for (let i = 0; i <= n; i++) {
      const [x, y] = at((i / n) * total);
      tag(new THREE.SphereGeometry(i === n ? 0.15 : 0.075, 10, 8), x, y, i / n);
    }
    // the cable itself never lights: "along" past the end
    for (let i = 0; i < path.length - 1; i++) {
      const vertical = path[i][0] === path[i + 1][0];
      if (spans[i] < 0.01) continue;
      tag(new THREE.BoxGeometry(vertical ? 0.04 : spans[i], vertical ? spans[i] : 0.04, 0.04), (path[i][0] + path[i + 1][0]) / 2, (path[i][1] + path[i + 1][1]) / 2, 9);
    }
    const g = new THREE.BufferGeometry();
    for (const [name, size] of [["position", 3], ["normal", 3], ["aAlong", 1]] as const) {
      g.setAttribute(name, new THREE.Float32BufferAttribute(parts.flatMap((p) => Array.from(p.attributes[name].array)), size));
    }
    for (const p of parts) p.dispose();
    const m = new THREE.ShaderMaterial({ vertexShader: wireVertex, fragmentShader: wireFragment, uniforms: { ...air, uCharge: { value: 0 } } });
    this.junk.push(g, m);
    return new THREE.Mesh(g, m);
  }

  draw(prev: GameView, next: GameView, alpha: number, cut: boolean, time: number, dt: number, puffs: Puffs, still: boolean) {
    this.doors.forEach((d) => {
      const b = next.doors[d.at];
      if (!b) return;
      const open = lerp(cut ? b.open : (prev.doors[d.at]?.open ?? b.open), b.open, alpha);
      // a heavy thing: it rattles as it starts and thuds when it is home
      if ((open <= 0 && d.was > 0) || (open >= 1 && d.was < 1)) {
        d.knock.velocity += open <= 0 ? -1.1 : 0.7;
        if (open <= 0 && !cut && !still) puffs.dust(time, d.leaf.position.x + 0.2, d.y, 0.7);
      }
      const moving = open !== d.was && !still;
      d.was = open;
      pull(d.knock, 0, 300, 14, dt);
      d.leaf.position.y = d.y + open * d.h + Math.max(0, d.knock.value) + (moving ? Math.sin(time * 90) * 0.006 : 0);
    });
    let lamp = 0;
    for (const [i, p] of this.plates.entries()) {
      const down = next.plates[i]?.down ?? false;
      const left = next.plates[i]?.left;
      const lifted = p.tall - 0.075;
      p.sink = ease(p.sink, down ? 0.075 + lifted * (left ?? 1) : 0, 22, dt);
      p.plate.position.y = p.y + lifted - p.sink;
      // close to it and still up, it lights up: this can be pressed
      const { x, y } = next.gufi;
      p.near = ease(p.near, !down && Math.abs(x - p.x) < 3.4 && Math.abs(y - p.y) < 2.5 ? 1 : 0, 7, dt);
      p.hint.position.y = p.plate.position.y + 0.135;
      if (p.glow && p.glow.material.uniforms.uFlat.value) p.glow.position.y = p.plate.position.y + 0.14;
      p.hint.visible = p.near > 0.01;
      p.hint.material.uniforms.uGain.value = p.near * 0.9;
      if (p.door < 0) continue;
      p.charge = cut && !down ? 0 : Math.max(0, Math.min(1, p.charge + (down ? dt * 4 : -dt * 3)));
      // its bulbs are the clock: they go out one by one, back from the far end
      const shown = left !== undefined && left < 1 ? Math.min(p.charge, left) : p.charge;
      p.wire!.material.uniforms.uCharge.value = shown;
      const lit = p.charge >= 1 ? (left === undefined ? 1 : 0.35 + 0.65 * left) : 0;
      p.glow!.material.uniforms.uGain.value = ease(p.glow!.material.uniforms.uGain.value, lit * 1.3, 14, dt);
      this.lamps[lamp++].power = p.charge * p.charge;
    }
  }

  dispose() {
    for (const j of this.junk) j.dispose();
  }
}

/** Lays a glow flat on the floor, a little longer than deep. */
function lieDown(glow: ReturnType<typeof halo>, x: number, y: number, size = glow.scale.x) {
  glow.position.set(x, y, 0.05);
  glow.rotation.x = -Math.PI / 2;
  glow.scale.set(size, size * 1.15, 1);
  glow.material.uniforms.uFlat.value = 1;
}

/** An empty cable reel, as tall as the trouble it means: two flanges, a drum, spokes that show it roll. */
function reel(r: number): THREE.BufferGeometry {
  const b = new Builder();
  const wood: Paint = { color: "#8a6748", wear: 1 };
  const dim: Paint = { color: "#4d3826", wear: 0.9 };
  for (const z of [-0.62, 0.62]) {
    const ring = new THREE.Shape().absarc(0, 0, r - 0.03, 0, Math.PI * 2, false);
    const holes = Math.max(3, Math.round(r * 6));
    for (let i = 0; i < holes; i++) {
      const a = (i / holes) * Math.PI * 2;
      ring.holes.push(new THREE.Path().absarc(Math.cos(a) * r * 0.64, Math.sin(a) * r * 0.64, r * 0.17, 0, Math.PI * 2, true));
    }
    b.extrude(ring, 0.1, wood, { z });
    b.add(new THREE.TorusGeometry(r - 0.035, 0.035, 8, 40), { color: "#23272a", shine: 0.6, wear: 0.6 }, { z });
    b.slab(r * 1.5, r * 0.13, 0.05, 0.02, dim, { z: z + Math.sign(z) * 0.1 });
  }
  b.add(new THREE.CylinderGeometry(r * 0.5, r * 0.5, 1.2, 24), { color: "#1c2023", wear: 0.5 }, { rx: Math.PI / 2 });
  for (let i = 0; i < 5; i++) b.add(new THREE.TorusGeometry(r * 0.53, 0.05, 6, 28), { color: "#101214", shine: 0.5, wear: 0.3 }, { z: -0.42 + i * 0.21 });
  return b.build();
}

export class Rollers {
  readonly group = new THREE.Group();
  private readonly items;
  constructor(level: LevelData, world: THREE.Material) {
    this.items = level.rollers.map((r) => {
      const mesh = new THREE.Mesh(reel(r.r), world);
      mesh.layers.enable(CASTS);
      this.group.add(mesh);
      return { mesh, r: r.r, dust: 0 };
    });
  }
  draw(prev: GameView, next: GameView, alpha: number, cut: boolean, time: number, puffs: Puffs, still: boolean) {
    this.items.forEach((it, i) => {
      const b = next.rollers[i];
      it.mesh.visible = b?.active ?? false;
      if (!b?.active) return;
      const a = prev.rollers[i];
      const jump = cut || !a?.active || Math.abs(a.x - b.x) > 1;
      const x = jump ? b.x : lerp(a.x, b.x, alpha);
      const y = jump ? b.y : lerp(a.y, b.y, alpha);
      // wood on uneven plates: it knocks a little, in step with its own turning
      const turn = -x / it.r;
      it.mesh.position.set(x, y + (still ? 0 : Math.abs(Math.sin(turn * 1.5)) * 0.018), -0.05);
      it.mesh.rotation.z = turn;
      if (!still && time > it.dust) {
        it.dust = time + 0.11;
        puffs.dust(time, x - Math.sign(b.x - (a?.x ?? b.x)) * it.r * 0.4, y - it.r, 0.1);
      }
    });
  }
  dispose() {
    for (const it of this.items) it.mesh.geometry.dispose();
  }
}
