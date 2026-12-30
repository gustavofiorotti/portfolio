import * as THREE from "three";
import { KEY, WELL } from "@/components/mascot/switch-model";
import type { Broken } from "./broken-light";

type P = [number, number];

/** The hole in the plaster: a rounded box with a ragged edge, `grow` px bigger than the box in the wall. */
function ragged(grow: number, rough: number, seed: number): P[] {
  return Array.from({ length: 34 }, (_, i) => {
    const a = (i / 34) * Math.PI * 2, c = Math.cos(a), k = Math.sin(a);
    const v = Math.sin(i * 91.7 + seed) * 43758.5453;
    const r = 1 / ((Math.abs(c) / 21) ** 4 + (Math.abs(k) / 32) ** 4) ** 0.25 + grow + (v - Math.floor(v)) * rough;
    return [c * r, k * r];
  });
}
const shape = (points: P[]) => new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
const tube = (points: number[][], r: number, steps = 26) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(([x, y, z]) => new THREE.Vector3(x, y, z))), steps, r, 8);

const WIRES = [
  { color: "#b8322a", from: [-9, 14, -15], path: [[-4, 2, 6], [-11, -9, 15], [-15, -24, 13], [-10, -34, 17]] },
  { color: "#3f6c9c", from: [2, 18, -15], path: [[4, 6, 9], [1, -9, 18], [6, -22, 15], [3, -40, 18]] },
  { color: "#c9942f", from: [10, 12, -15], path: [[14, 8, 6], [19, -2, 14], [21, -14, 13], [28, -20, 17]] },
];

/** The wall switch after the last blow: the box in the wall, open, its wires out and the key hanging from one. */
export function brokenSwitch(): Broken {
  const root = new THREE.Group();
  const add = (g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[], to: THREE.Object3D = root) => {
    const mesh = new THREE.Mesh(g, m);
    to.add(mesh);
    return mesh;
  };
  const plaster = new THREE.MeshStandardMaterial({ color: "#cfc7b8", roughness: 1 });
  const crumb = new THREE.MeshStandardMaterial({ color: "#8f8576", roughness: 1, flatShading: true });
  const china = new THREE.MeshPhysicalMaterial({ color: "#efebe2", roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.2 });
  const steel = new THREE.MeshStandardMaterial({ color: "#5d6163", roughness: 0.5, metalness: 0.4, side: THREE.DoubleSide });
  const copper = new THREE.MeshStandardMaterial({ color: "#d98a4e", roughness: 0.3, metalness: 0.5 });

  // the torn plaster round it, as thick as it is, and the steel box behind
  const ring = shape(ragged(6, 8, 4));
  ring.holes.push(new THREE.Path(ragged(0, 2.6, 11).map(([x, y]) => new THREE.Vector2(x, y))));
  add(new THREE.ExtrudeGeometry(ring, { depth: 5, bevelThickness: 1, bevelSize: 1, bevelSegments: 1 }).translate(0, 0, -7), [plaster, crumb]);
  const box = new THREE.BoxGeometry(44, 66, 20);
  box.translate(0, 0, -14);
  // no front: one looks into it
  box.setIndex(Array.from(box.index!.array).filter((_, i) => Math.floor(i / 6) !== 4));
  add(box, steel);
  for (const y of [-25, 25]) add(new THREE.CylinderGeometry(3, 3, 5, 14).rotateX(Math.PI / 2).translate(0, y, -7), steel);

  // two bits of the plate still held by their screws
  const left: P[][] = [[[-26, 44], [-6, 46], [2, 36], [-9, 33], [-14, 23], [-28, 26]], [[27, -20], [29, -42], [12, -45], [4, -36], [14, -32], [19, -23]]];
  for (const points of left) {
    const g = new THREE.ExtrudeGeometry(shape(points), { depth: 4, bevelThickness: 0.8, bevelSize: 0.8, bevelSegments: 2 });
    add(g, [china, crumb]).rotation.z = 0.02;
  }

  const loose = WIRES.map(({ color, from, path }) => {
    const g = new THREE.Group();
    const [ex, ey, ez] = path[path.length - 1], [bx, by] = path[path.length - 2];
    const l = Math.hypot(ex - bx, ey - by);
    const tip = [ex + ((ex - bx) / l) * 7, ey + ((ey - by) / l) * 7, ez + 1];
    const local = (p: number[]) => [p[0] - from[0], p[1] - from[1], p[2] - from[2]];
    add(tube([from, ...path].map(local), 1.8), new THREE.MeshStandardMaterial({ color, roughness: 0.45 }), g);
    // bare copper: a few threads that part at the end
    for (const d of [-1.6, 0, 1.6]) add(tube([path[path.length - 1], [(ex + tip[0]) / 2 + d * 0.3, (ey + tip[1]) / 2, ez], [tip[0] + d, tip[1], tip[2]]].map(local), 0.5, 8), copper, g);
    g.position.set(from[0], from[1], from[2]);
    root.add(g);
    return { g, tip };
  });

  // the key, at the end of the blue one
  const key = new THREE.Group();
  const face = new THREE.Shape();
  const w = KEY.w / 2, h = KEY.h / 2, r = 4;
  face.moveTo(-w + r, -h).lineTo(w - r, -h).quadraticCurveTo(w, -h, w, -h + r).lineTo(w, h - r).quadraticCurveTo(w, h, w - r, h).lineTo(-w + r, h).quadraticCurveTo(-w, h, -w, h - r).lineTo(-w, -h + r).quadraticCurveTo(-w, -h, -w + r, -h);
  add(new THREE.ExtrudeGeometry(face, { depth: KEY.depth, bevelThickness: 1.4, bevelSize: 1.2, bevelSegments: 3, curveSegments: 6 }), china, key);
  add(new THREE.BoxGeometry(KEY.w * 0.6, 2, 0.8).translate(0, WELL.h * 0.36, KEY.depth + 1.6), new THREE.MeshStandardMaterial({ color: "#c41e1a", roughness: 0.4 }), key);
  key.children.forEach((o) => o.position.set(0, -h - 1, -KEY.depth / 2));
  const [, blue] = loose;
  key.position.set(3 - WIRES[1].from[0], -44 - WIRES[1].from[1], 18 - WIRES[1].from[2]);
  blue.g.add(key);

  return {
    root,
    tip: new THREE.Vector3(...(loose[0].tip as [number, number, number])),
    sway(s, kick) {
      root.rotation.y = 0.16 + Math.sin(s * 0.7) * 0.05;
      loose.forEach(({ g }, i) => (g.rotation.z = Math.sin(s * (1.5 + i * 0.4) + i) * 0.035 + Math.sin(s * 53 + i) * 0.03 * kick));
      key.rotation.set(0.12, -0.3 + Math.sin(s * 0.9) * 0.3, Math.sin(s * 1.7) * 0.1 + 0.12);
    },
  };
}
