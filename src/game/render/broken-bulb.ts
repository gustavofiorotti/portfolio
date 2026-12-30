import * as THREE from "three";
import type { Broken } from "./broken-light";

/** The bulb's outline up to where it broke, from its foot: how wide and how high, in px. */
const OUTLINE = [[6.4, 0], [7, 4], [9.6, 10], [13.4, 17], [16.4, 24], [17, 31], [15.6, 38], [11.5, 44]];
/** Height of the break all the way round: on one side nearly the whole bulb still stands, on the other it is low. */
const TEETH = [27, 21, 25, 19, 31, 28, 42, 37, 44, 33, 40, 29, 34, 22];
const ROUND = 96;
const ROWS = 10;

const lerp = THREE.MathUtils.lerp;
const radius = (y: number) => {
  const i = Math.max(1, OUTLINE.findIndex(([, h]) => h >= y));
  const [r0, y0] = OUTLINE[i - 1], [r1, y1] = OUTLINE[i];
  return lerp(r0, r1, (y - y0) / (y1 - y0));
};
const cutAt = (turn: number) => {
  const t = (turn / (Math.PI * 2)) * TEETH.length, i = Math.floor(t);
  return lerp(TEETH[i % TEETH.length], TEETH[(i + 1) % TEETH.length], t - i);
};
const on = (turn: number, y: number, out = 0) => new THREE.Vector3(Math.sin(turn) * (radius(y) + out), y, Math.cos(turn) * (radius(y) + out));

/** The glass left in the socket, open and jagged at the top. */
function collar(): THREE.BufferGeometry {
  const p: number[] = [], index: number[] = [];
  for (let i = 0; i <= ROUND; i++) {
    const turn = (i / ROUND) * Math.PI * 2, top = cutAt(turn);
    for (let j = 0; j <= ROWS; j++) p.push(...on(turn, (top * j) / ROWS).toArray());
  }
  for (let i = 0; i < ROUND; i++) for (let j = 0; j < ROWS; j++) {
    const a = i * (ROWS + 1) + j, b = a + ROWS + 1;
    index.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

const wire = (points: number[][], r: number, closed = false, type: "catmullrom" | "centripetal" = "centripetal", steps = 40) =>
  new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(([x, y, z]) => new THREE.Vector3(x, y, z)), closed, type), steps, r, 6, closed);

/** The bulb from Bobby's hand after the last blow: the socket, a crown of glass, the torn filament. */
export function brokenBulb(): Broken {
  const root = new THREE.Group();
  const add = (g: THREE.BufferGeometry, m: THREE.Material) => {
    const mesh = new THREE.Mesh(g, m);
    root.add(mesh);
    return mesh;
  };
  const steel = new THREE.MeshStandardMaterial({ color: "#a8a49b", roughness: 0.32, metalness: 0.55 });
  const brass = new THREE.MeshStandardMaterial({ color: "#c08a4a", roughness: 0.35, metalness: 0.5 });
  const black = new THREE.MeshStandardMaterial({ color: "#26231f", roughness: 0.6 });

  // the socket: a sleeve with a screw thread round it, the black ring and the contact
  add(new THREE.CylinderGeometry(7.6, 7.2, 17, 28).translate(0, -8, 0), steel);
  const thread = Array.from({ length: 73 }, (_, i) => [Math.sin((i / 18) * Math.PI * 2) * 7.7, -2.5 - (i / 72) * 12.5, Math.cos((i / 18) * Math.PI * 2) * 7.7]);
  add(wire(thread, 1.05, false, "centripetal", 160), steel);
  add(new THREE.CylinderGeometry(6.6, 4.2, 4, 24).translate(0, -18.4, 0), black);
  add(new THREE.SphereGeometry(2.9, 16, 8).scale(1, 0.6, 1).translate(0, -20.6, 0), brass);

  // inside it: the glass stem, its two wires, and the filament torn in two
  const glass = (opacity: number, side: THREE.Side) => new THREE.MeshPhysicalMaterial({ color: "#dfe6e4", roughness: 0.06, transparent: true, opacity, side, depthWrite: false, clearcoat: 1, clearcoatRoughness: 0.05 });
  add(new THREE.CylinderGeometry(1.7, 4.4, 12, 16).translate(0, 5, 0), glass(0.35, THREE.FrontSide)).renderOrder = 1;
  add(wire([[-1.2, 8, 0], [-3, 15, 0.6], [-6.4, 25, 1]], 0.62), brass);
  add(wire([[1.2, 8, 0], [3.4, 16, -0.4], [6, 22, 0.4]], 0.62), brass);
  const coil = (from: number[], turns: number, step: number[]) => Array.from({ length: turns * 8 + 1 }, (_, i) => [from[0] + step[0] * i + Math.sin((i / 8) * Math.PI * 2) * 0.9, from[1] + step[1] * i, from[2] + Math.cos((i / 8) * Math.PI * 2) * 0.9]);
  add(wire(coil([-6.4, 25, 1], 4, [0.17, -0.12]), 0.3, false, "centripetal", 90), brass);
  add(wire(coil([6, 22, 0.4], 3, [-0.05, -0.26]), 0.3, false, "centripetal", 70), brass);

  // the crown: its far side first, then the near one, and the thickness of the glass along the break
  const crown = collar();
  add(crown, glass(0.3, THREE.BackSide)).renderOrder = 0;
  add(crown, glass(0.24, THREE.FrontSide)).renderOrder = 2;
  const edge = new THREE.MeshPhysicalMaterial({ color: "#eef6f4", roughness: 0.12, clearcoat: 1 });
  const rim = Array.from({ length: TEETH.length * 4 }, (_, i) => {
    const turn = (i / (TEETH.length * 4)) * Math.PI * 2;
    return on(turn, cutAt(turn)).toArray();
  });
  add(wire(rim, 0.55, true, "centripetal", 260), edge).renderOrder = 3;
  // two cracks run down from the teeth
  for (const [turn, low, off] of [[0.35, 4, 0.22], [-0.75, 6, -0.18]]) {
    const top = cutAt((turn + Math.PI * 2) % (Math.PI * 2));
    add(wire([0, 0.35, 0.65, 1].map((k, i) => on(turn + off * k * (i === 1 ? 1.6 : 1), lerp(top, low, k), 0.15).toArray()), 0.22), edge).renderOrder = 3;
  }

  const inner = root;
  const holder = new THREE.Group();
  holder.add(inner);
  inner.position.y = -8;
  return {
    root: holder,
    tip: new THREE.Vector3(1, 14, 2),
    // tipped towards us, so one looks down into the crown
    sway(s, kick) {
      holder.rotation.set(0.42 + Math.sin(s * 1.3) * 0.03, -0.35 + Math.sin(s * 0.8) * 0.16, 0.1 + Math.sin(s * 57) * 0.05 * kick);
    },
  };
}
