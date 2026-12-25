"use client";
/* eslint-disable react-hooks/immutability -- three.js frame loop: camera and groups are mutated per frame by design */
import { useEffect, useMemo, useRef } from "react";
import { createPortal, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { BLOWS, RIP, ripSeconds } from "@/game/ui/rip";
import { useOverlay } from "./overlays";
import { COLORS, KEY, PLATE, WELL } from "./switch-model";

type P = [number, number];

/** Where his fist lands, in px from the middle of the plate (y up). */
const HIT: P = [-9, 10];
const GRAVITY = 1700; // px/s²

const seeded = (seed: number) => {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
};

/** The part of a convex polygon where `side` is not negative. */
function cut(poly: P[], side: (p: P) => number): P[] {
  const out: P[] = [];
  poly.forEach((p, i) => {
    const q = poly[(i + 1) % poly.length];
    const a = side(p), b = side(q);
    if (a >= 0) out.push(p);
    if (a * b < 0) out.push([p[0] + ((q[0] - p[0]) * a) / (a - b), p[1] + ((q[1] - p[1]) * a) / (a - b)]);
  });
  return out;
}

export const area = (poly: P[]) => Math.abs(poly.reduce((s, p, i) => s + p[0] * poly[(i + 1) % poly.length][1] - poly[(i + 1) % poly.length][0] * p[1], 0)) / 2;

function outline(): P[] {
  const { w, h, r } = PLATE;
  const out: P[] = [];
  for (const [cx, cy, from] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) {
    for (let i = 0; i <= 5; i++) {
      const a = (from + i / 5) * (Math.PI / 2);
      out.push([cx * (w / 2 - r) + Math.cos(a) * r, cy * (h / 2 - r) + Math.sin(a) * r]);
    }
  }
  return out;
}

/** The plate in pieces, small where he hits and larger away from it; the cracks also run from the well's corners, as they would. */
export function fracture(): P[][] {
  const rnd = seeded(77);
  const sites: P[] = [];
  for (let i = 0; i < 26; i++) {
    const a = i * 2.4 + rnd() * 0.7, r = 5 + (i / 26) ** 1.3 * 56;
    sites.push([HIT[0] + Math.cos(a) * r, HIT[1] + Math.sin(a) * r * 1.2]);
  }
  const x = WELL.w / 2, y = WELL.h / 2;
  // round the well: two sides, a top and a bottom, none of them overlapping
  const around: ((p: P) => number)[][] = [[(p) => -x - p[0]], [(p) => p[0] - x], [(p) => p[1] - y, (p) => p[0] + x, (p) => x - p[0]], [(p) => -y - p[1], (p) => p[0] + x, (p) => x - p[0]]];
  const pieces: P[][] = [];
  for (const s of sites) {
    let cell = outline();
    for (const o of sites) if (o !== s) cell = cut(cell, (p) => (p[0] - o[0]) ** 2 + (p[1] - o[1]) ** 2 - (p[0] - s[0]) ** 2 - (p[1] - s[1]) ** 2);
    if (cell.length < 3) continue;
    for (const strip of around) {
      const piece = strip.reduce(cut, cell);
      if (piece.length > 2 && area(piece) > 0.5) pieces.push(piece);
    }
  }
  return pieces;
}

/** With reduced motion nothing flies or shakes: cracked at the first blow, and at the last simply broken. */
export function calmly(t: number): number {
  if (t < BLOWS[0] || !matchMedia("(prefers-reduced-motion: reduce)").matches) return t;
  return t < RIP ? BLOWS[0] + 0.5 : Math.max(t, RIP + 6);
}

const jolt = (t: number) => BLOWS.reduce((sum, b) => (t > b && t < b + 0.4 ? sum + Math.sin((t - b) * 62) * (1 - (t - b) / 0.4) : sum), 0);
const settle = (u: number) => 1 - (1 - Math.min(1, Math.max(0, u))) ** 3;

type Shard = { mesh: THREE.Mesh; x: number; y: number; far: number; from: number; v: THREE.Vector3; spin: THREE.Vector3 };
type Spark = { mesh: THREE.Mesh; at: number; life: number; v: THREE.Vector3; x: number; y: number };

const tube = (points: number[][], r: number) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(([x, y, z]) => new THREE.Vector3(x, y, z))), 18, r, 7);

function build() {
  const rnd = seeded(4242);
  const plate = new THREE.MeshPhysicalMaterial({ roughness: 0.45, clearcoat: 0.5, clearcoatRoughness: 0.35 });
  const raw = new THREE.MeshStandardMaterial({ roughness: 1 }); // the broken edge: chalky, never glazed
  const key = new THREE.MeshPhysicalMaterial({ roughness: 0.28, clearcoat: 0.8, clearcoatRoughness: 0.2 });
  const band = new THREE.MeshBasicMaterial();
  const hole = new THREE.MeshStandardMaterial({ color: "#1b1815", roughness: 1 });
  const rim = new THREE.MeshStandardMaterial({ color: "#8d867b", roughness: 1 });
  const copper = new THREE.MeshStandardMaterial({ color: "#d98a4e", roughness: 0.35, metalness: 0.5 });
  const spark = new THREE.MeshBasicMaterial({ color: "#ffbe3d" });
  const root = new THREE.Group();

  // the box in the wall, seen once the plate is gone, with crumbled plaster round it
  const ragged = (grow: number, seed: number) => {
    const r = seeded(seed);
    const s = new THREE.Shape();
    for (let i = 0; i < 30; i++) {
      const a = (i / 30) * Math.PI * 2, c = Math.cos(a), k = Math.sin(a);
      const box = 1 / Math.max(Math.abs(c) / 19, Math.abs(k) / 30) + grow + r() * 3.4;
      if (i) s.lineTo(c * box, k * box);
      else s.moveTo(c * box, k * box);
    }
    return new THREE.ShapeGeometry(s);
  };
  const wall = new THREE.Group();
  const inner = new THREE.Mesh(ragged(0, 9), hole), outer = new THREE.Mesh(ragged(3.2, 31), rim);
  inner.position.z = -8;
  outer.position.z = -8.6;
  wall.add(outer, inner);
  root.add(wall);

  // while the plate still hangs there: the dark seen through its cracks, and its shadow on the wall
  const behind = new THREE.Mesh(new THREE.PlaneGeometry(PLATE.w - 7, PLATE.h - 7), new THREE.MeshBasicMaterial({ color: "#57514a" }));
  behind.position.z = -PLATE.depth - 0.4;
  const cast = new THREE.Mesh(
    new THREE.PlaneGeometry(PLATE.w * 1.6, PLATE.h * 1.45),
    new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { uDark: { value: 0.3 } },
      vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: "uniform float uDark; varying vec2 vUv; void main() { vec2 p = abs(vUv - 0.5) * 2.0; gl_FragColor = vec4(0.0, 0.0, 0.0, uDark * smoothstep(1.0, 0.45, p.x) * smoothstep(1.0, 0.55, p.y)); }",
    }),
  );
  cast.position.z = -PLATE.depth - 6;
  root.add(behind, cast);

  const wires = [
    { color: "#c41e1a", x: -7, path: [[0, 0, -8], [-3, 5, 4], [-10, -6, 12], [-13, -24, 11], [-9, -36, 13]] },
    { color: "#4a6f96", x: 1, path: [[0, 0, -8], [2, 4, 6], [1, -12, 14], [5, -29, 12], [2, -45, 14]] },
    { color: "#d9a441", x: 8, path: [[0, 0, -8], [5, 6, 5], [12, 0, 12], [16, -13, 11], [23, -20, 13]] },
  ].map(({ color, x, path }) => {
    const g = new THREE.Group();
    const end = path[path.length - 1], before = path[path.length - 2];
    const dir = [end[0] - before[0], end[1] - before[1]], l = Math.hypot(dir[0], dir[1]);
    const tip = [end[0] + (dir[0] / l) * 6, end[1] + (dir[1] / l) * 6, end[2]];
    g.add(new THREE.Mesh(tube(path, 1.7), new THREE.MeshStandardMaterial({ color, roughness: 0.55 })), new THREE.Mesh(tube([end, tip], 0.9), copper));
    g.position.set(x, 4, 0);
    root.add(g);
    return { g, tip: [tip[0] + x, tip[1] + 4] as P };
  });

  const shards: Shard[] = fracture().map((poly) => {
    const x = poly.reduce((s, p) => s + p[0], 0) / poly.length, y = poly.reduce((s, p) => s + p[1], 0) / poly.length;
    const geometry = new THREE.ExtrudeGeometry(new THREE.Shape(poly.map((p) => new THREE.Vector2(p[0] - x, p[1] - y))), { depth: PLATE.depth, bevelEnabled: false });
    geometry.translate(0, 0, -PLATE.depth);
    const mesh = new THREE.Mesh(geometry, [plate, raw]);
    root.add(mesh);
    const far = Math.hypot(x - HIT[0], y - HIT[1]);
    // the second blow already takes a few off, near his fist
    const early = far < 24 && rnd() < 0.45;
    const push = (early ? 60 : 150 + rnd() * 330) * (1.25 - Math.min(0.8, far / 70));
    const a = Math.atan2(y - HIT[1], x - HIT[0]) + (rnd() - 0.5) * 0.9;
    return {
      mesh, x, y, far, from: early ? BLOWS[1] + rnd() * 0.04 : RIP + far * 0.0006,
      v: new THREE.Vector3(Math.cos(a) * push, Math.sin(a) * push + 110 + rnd() * 120, 40 + rnd() * 160),
      spin: new THREE.Vector3((rnd() - 0.5) * 22, (rnd() - 0.5) * 22, (rnd() - 0.5) * 15),
    };
  });

  // the rocker: pops out crooked at the second blow, then dangles from a wire
  const rocker = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(KEY.w, KEY.h, KEY.depth), key);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(KEY.w * 0.6, 2, 0.6), band);
  stripe.position.set(0, KEY.h / 2 - KEY.h * 0.09, KEY.depth / 2 + 0.3);
  rocker.add(body, stripe);
  root.add(rocker);

  const bit = new THREE.BoxGeometry(1, 1, 1);
  const sparks: Spark[] = [];
  const burst = (at: number, n: number, [x, y]: P, force: number) => {
    for (let i = 0; i < n; i++) {
      const mesh = new THREE.Mesh(bit, spark);
      const a = rnd() * Math.PI * 2, f = force * (0.3 + rnd());
      root.add(mesh);
      sparks.push({ mesh, at: at + rnd() * 0.05, life: 0.18 + rnd() * 0.4, v: new THREE.Vector3(Math.cos(a) * f, Math.sin(a) * f + force * 0.35, 60 + rnd() * 80), x, y });
    }
  };
  burst(BLOWS[0], 5, HIT, 130);
  burst(BLOWS[1], 12, HIT, 230);
  burst(RIP, 34, [0, 0], 380);
  // and then the bare ends, at uneven moments, until it is dark
  [0.32, 0.55, 0.63, 0.98, 1.26, 1.33].forEach((d, i) => burst(RIP + d, 7, wires[i % 3].tip, 150));

  const dispose = () => {
    root.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      o.geometry.dispose();
      for (const m of [o.material].flat()) m.dispose();
    });
  };
  return { root, behind, cast, wall, wires, shards, rocker, sparks, plate, raw, key, band, dispose };
}

/** Everything at `t` seconds of the break (rip.ts): nothing is accumulated, any moment can be drawn alone. */
function pose(s: ReturnType<typeof build>, t: number) {
  const shake = jolt(t);
  const crooked = settle((t - BLOWS[1]) / 0.12);
  const tilt = -THREE.MathUtils.degToRad(2.5 + 9 * crooked + shake * 3.5);
  const cos = Math.cos(tilt), sin = Math.sin(tilt);
  s.wall.visible = t >= BLOWS[1];
  s.behind.visible = s.cast.visible = t < RIP;
  s.behind.rotation.z = tilt;
  s.cast.rotation.z = tilt;
  s.cast.position.set(shake * 1.2, -7 - crooked * 5, s.cast.position.z);
  for (const w of s.wires) w.g.visible = t >= BLOWS[1];
  s.wires.forEach(({ g }, i) => {
    const since = Math.max(0, t - RIP);
    g.scale.setScalar(t < RIP ? 0.45 : 0.45 + 0.55 * settle(since / 0.14));
    g.rotation.z = t < RIP ? 0 : Math.sin(since * (9 + i * 1.7)) * 0.42 * Math.exp(-since * 1.7);
  });
  for (const p of s.shards) {
    const since = t - p.from;
    // on the wall: cracks open from his fist outwards, wider with each blow
    const open = t < BLOWS[1] ? Math.max(0, 1 - p.far / 46) * 0.075 : 0.035 + Math.max(0, 1 - p.far / 60) * 0.06;
    p.mesh.scale.setScalar(1 - open);
    const x = p.x * cos - p.y * sin + shake * 1.2, y = p.x * sin + p.y * cos - crooked * 3;
    if (since <= 0) {
      p.mesh.position.set(x, y, crooked * Math.max(0, 12 - p.far) * 0.25);
      p.mesh.rotation.set(0, 0, tilt);
    } else {
      p.mesh.position.set(x + p.v.x * since, y + p.v.y * since - (GRAVITY * since * since) / 2, 2 + p.v.z * since);
      p.mesh.rotation.set(p.spin.x * since, p.spin.y * since, tilt + p.spin.z * since);
    }
  }
  const since = t - RIP;
  if (since <= 0) {
    s.rocker.position.set(crooked * 2, -crooked * 4, -WELL.depth / 2 + crooked * 5);
    s.rocker.rotation.set(0.35 + shake * 0.12, crooked * 0.3, tilt - crooked * 0.24);
  } else {
    // swings at the end of the middle wire
    const out = settle(since / 0.2), swing = Math.sin(since * 7.2) * 0.75 * Math.exp(-since * 1.1);
    s.rocker.position.set(3 + Math.sin(swing) * 52, 4 - out * Math.cos(swing) * 58, 10 + out * 8);
    s.rocker.rotation.set(0.2 + Math.sin(since * 9) * 0.5 * Math.exp(-since), Math.sin(since * 4.3) * 0.9 * Math.exp(-since * 0.7), swing + 0.2);
  }
  for (const k of s.sparks) {
    const age = t - k.at;
    k.mesh.visible = age > 0 && age < k.life;
    if (!k.mesh.visible) continue;
    const vy = k.v.y - 900 * age;
    k.mesh.position.set(k.x + k.v.x * age, k.y + k.v.y * age - 450 * age * age, 16 + k.v.z * age);
    k.mesh.rotation.z = Math.atan2(vy, k.v.x);
    const left = 1 - age / k.life;
    k.mesh.scale.set(2 + 7 * left, 1.5 * left + 0.4, 1);
  }
}

/** Room round the switch for what flies off it; below, all the way out of the screen. */
const ROOM = 230;
const DIST = 900;

/**
 * The wall switch while Bobby breaks it (the game's opening): takes the place of Switch3D from the
 * first blow on, same size and glaze. Cracks, a crooked plate, then a burst: shards fall out of the
 * page and leave a hole in the wall, live wires and the rocker dangling.
 */
export function SmashedSwitch({ dark }: { dark: boolean }) {
  const invalidate = useThree((s) => s.invalidate);
  const scene = useMemo(() => new THREE.Scene(), []);
  const camera = useMemo(() => new THREE.PerspectiveCamera(20, 1, 1, 3000), []);
  const parts = useRef<ReturnType<typeof build> | null>(null);
  // nothing is built unless he does break it
  useEffect(() => () => {
    parts.current?.root.removeFromParent();
    parts.current?.dispose();
    parts.current = null;
  }, []);

  const spot = useRef({ x: 0, y: 0 });
  useOverlay({
    scene,
    camera,
    rect: () => {
      if (ripSeconds() < BLOWS[0]) return null;
      const el = document.querySelector<HTMLElement>(".mascot-switch");
      if (!el || el.classList.contains("is-plain")) return null;
      const r = el.getBoundingClientRect();
      const x = r.x + r.width / 2, y = r.y + r.height / 2;
      spot.current = { x, y };
      return new DOMRect(x - ROOM, y - ROOM, ROOM * 2, Math.max(ROOM * 2, innerHeight - y + ROOM));
    },
    prepare: (r) => {
      if (!parts.current) {
        parts.current = build();
        scene.add(parts.current.root);
      }
      const c = COLORS[dark ? "dark" : "light"];
      parts.current.plate.color.set(c.plate);
      parts.current.raw.color.set(c.down);
      parts.current.cast.material.uniforms.uDark.value = c.shadow;
      parts.current.key.color.set(c.up);
      parts.current.band.color.set(c.band);
      pose(parts.current, calmly(ripSeconds()));
      // 1:1 px at z = 0, with the lens right in front of the switch although the box runs further down
      const tall = 2 * Math.max(spot.current.y - r.top, r.bottom - spot.current.y);
      camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(tall / 2 / DIST));
      camera.aspect = r.width / tall;
      camera.setViewOffset(r.width, tall, 0, tall / 2 - (spot.current.y - r.top), r.width, r.height);
      camera.position.set(0, 0, DIST);
      camera.updateProjectionMatrix();
      invalidate();
    },
  });

  return createPortal(
    <>
      <ambientLight intensity={dark ? 0.9 : 1.6} />
      <hemisphereLight args={["#ffffff", "#8a8070", dark ? 0.5 : 0.7]} />
      <directionalLight position={[-60, 160, 140]} intensity={dark ? 1.6 : 1.9} />
    </>,
    scene,
  );
}
