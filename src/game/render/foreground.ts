import * as THREE from "three";
import type { LevelData } from "../core/types";
import { AIR, type AirUniforms } from "./air";
import { random } from "./random";
import { baseOf, ceilingOf } from "./scenery";

const vertex = /* glsl */ `
  attribute float aAcross; // -1..1 over the ribbon's width
  attribute float aSoft;   // how much of the width is blur
  varying float vAcross, vSoft;
  void main() {
    vAcross = aAcross; vSoft = aSoft;
    gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0);
  }`;
const fragment = /* glsl */ `
  #define STEPS 1
  ${AIR}
  varying float vAcross, vSoft;
  void main() {
    float a = 1.0 - smoothstep(1.0 - vSoft, 1.0, abs(vAcross));
    gl_FragColor = finish(uLow * 0.16, a * 0.94);
  }`;

type Ribbon = { points: [number, number][]; z: number; w: number; soft: number };

/** Out-of-focus shapes between the lens and the path: they slide past faster than everything else. */
export function foreground(level: LevelData, air: AirUniforms) {
  const rnd = random(41);
  const ribbons: Ribbon[] = [];
  for (let x = -3; x < level.width; x += rnd.range(6, 11)) {
    // cables swinging down into the top of the frame: never low enough to hide the path
    const z = rnd.range(4.2, 6.2);
    const w = rnd.range(5, 10);
    const sag = rnd.range(1.6, 3);
    const here = level.sections.find((s) => x < s.toX) ?? level.sections[level.sections.length - 1];
    // over the top of the widest view there, and over its highest floor
    const top = baseOf(level, here) + ceilingOf(level, here) - 13 + Math.max(8.6, (here.camera?.height ?? 0) / 2 + (here.camera?.offsetY ?? 0) + 0.8);
    ribbons.push({ z, w: rnd.range(0.06, 0.14), soft: 0.8, points: Array.from({ length: 33 }, (_, i) => [x + (i / 32) * w, top - sag * 4 * (i / 32) * (1 - i / 32)]) });
    // and now and then a cut end, hanging straight
    if (rnd() > 0.5) ribbons.push({ z, w: 0.05, soft: 0.8, points: Array.from({ length: 9 }, (_, i) => [x + w * 0.4 + Math.sin(i * 0.4) * 0.12, top - i * 0.42]) });
  }
  const position: number[] = [];
  const across: number[] = [];
  const soft: number[] = [];
  const index: number[] = [];
  /** Where each ribbon is, and where its triangles start. They come in order of x. */
  const spans: { from: number; to: number; start: number }[] = [];
  for (const r of ribbons) {
    const xs = r.points.map((p) => p[0]);
    spans.push({ from: Math.min(...xs), to: Math.max(...xs), start: index.length });
    const base = position.length / 3;
    r.points.forEach(([x, y], i) => {
      const [ax, ay] = r.points[Math.max(0, i - 1)];
      const [bx, by] = r.points[Math.min(r.points.length - 1, i + 1)];
      const l = Math.hypot(bx - ax, by - ay);
      const nx = (-(by - ay) / l) * r.w;
      const ny = ((bx - ax) / l) * r.w;
      position.push(x + nx, y + ny, r.z, x - nx, y - ny, r.z);
      across.push(1, -1);
      soft.push(r.soft, r.soft);
      if (i) index.push(base + i * 2 - 2, base + i * 2 - 1, base + i * 2, base + i * 2 - 1, base + i * 2 + 1, base + i * 2);
    });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute("aAcross", new THREE.Float32BufferAttribute(across, 1));
  g.setAttribute("aSoft", new THREE.Float32BufferAttribute(soft, 1));
  g.setIndex(index);
  const m = new THREE.ShaderMaterial({ vertexShader: vertex, fragmentShader: fragment, uniforms: air, transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true });
  const mesh = new THREE.Mesh(g, m);
  mesh.frustumCulled = false;
  mesh.renderOrder = 8;
  const end = index.length;
  /** Draws only what hangs between these two x. */
  const only = (from: number, to: number) => {
    const first = spans.findIndex((s) => s.to > from);
    const past = spans.findLastIndex((s) => s.from < to) + 1;
    const start = spans[first]?.start ?? end;
    g.setDrawRange(start, Math.max(0, (spans[past]?.start ?? end) - start));
  };
  return { mesh, only };
}
