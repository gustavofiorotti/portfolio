import { Color, ConeGeometry, CylinderGeometry, Group, IcosahedronGeometry, InstancedMesh, Object3D, RepeatWrapping, TorusGeometry } from "three";
import { bend, lathe, many, merge, mesh, rng, smooth, texture, type Kit } from "./room-kit";
import type { Palette } from "./room-palette";

/** The cushion's cloth, as heights: a plain weave. */
function weave() {
  const t = texture(128, 128, (c) => {
    c.fillStyle = "rgb(128 128 128)";
    c.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 32; y++) {
      for (let x = 0; x < 32; x++) {
        const v = (x + y) % 2 ? 150 : 100;
        c.fillStyle = `rgb(${v} ${v} ${v})`;
        c.fillRect(x * 4 + 0.5, y * 4 + 0.5, 3, 3);
      }
    }
  }, true);
  t.wrapS = t.wrapT = RepeatWrapping;
  t.repeat.set(16, 5);
  return t;
}

/** The rug is an oval: its half width, its depth as a share of it, and how far it sits in front of the cushion. */
const RUG = 1.25;
const OVAL = 0.86;
const RUG_Z = 0.05;
const POMPOMS = 44;

function rug(bed: Group, p: Palette, kit: Kit, tufts: number) {
  const rnd = rng(5);
  const o = new Object3D();
  const c = new Color();
  const cloth = kit.glow(p.rug, 0.34, { roughness: 1 });
  const base = mesh(new CylinderGeometry(RUG - 0.07, RUG - 0.05, 0.03, 72), cloth, 0, 0.015, RUG_Z, bed);
  base.castShadow = false;
  base.scale.z = OVAL;

  // the pile: tufts that take the light as one soft surface (lit one by one they turned to noise under the flashlight)
  const blade = new ConeGeometry(0.021, 0.085, 4, 1, true);
  blade.translate(0, 0.0425, 0);
  const pileMat = kit.glow(p.rug, 0.34, { roughness: 1 });
  pileMat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace("#include <defaultnormal_vertex>", "vec3 transformedNormal = normalMatrix * vec3(0.0, 0.8, 0.6);");
  };
  pileMat.customProgramCacheKey = () => "pile";
  const pile = new InstancedMesh(blade, pileMat, tufts);
  for (let i = 0; i < tufts; i++) {
    // only the ring that shows around the cushion
    const r = Math.sqrt(0.56 + rnd() * 0.44) * (RUG - 0.05);
    const a = rnd() * Math.PI * 2;
    const s = 0.7 + rnd() * 0.6;
    o.position.set(Math.cos(a) * r, 0.02, RUG_Z + Math.sin(a) * r * OVAL);
    o.rotation.set((rnd() - 0.5) * 1.3, rnd() * 3, (rnd() - 0.5) * 1.3);
    o.scale.setScalar(s);
    o.updateMatrix();
    pile.setMatrixAt(i, o.matrix);
    pile.setColorAt(i, c.setScalar(0.8 + rnd() * 0.2));
  }
  many(pile, bed, false);

  // the pompoms: balls of wool, their lumps from a hash of each vertex's place
  const hash = (x: number) => {
    const v = Math.sin(x) * 43758.5453;
    return v - Math.floor(v);
  };
  const wool = bend(new IcosahedronGeometry(1, 4), (v) => {
    v.multiplyScalar(0.84 + 0.3 * hash(Math.round(v.x * 50) * 12.9 + Math.round(v.y * 50) * 78.2 + Math.round(v.z * 50) * 37.7));
  });
  const balls = new InstancedMesh(wool, kit.glow("white", 0.3, { roughness: 1 }, true), POMPOMS);
  const colors = [p.yellow, p.rug, p.sky, p.rug];
  for (let i = 0; i < POMPOMS; i++) {
    const a = (i / POMPOMS) * Math.PI * 2;
    o.position.set(Math.cos(a) * RUG, 0.058, RUG_Z + Math.sin(a) * RUG * OVAL);
    o.scale.setScalar(0.066 + rnd() * 0.008);
    o.rotation.set(rnd() * 6, rnd() * 6, 0);
    o.updateMatrix();
    balls.setMatrixAt(i, o.matrix);
    balls.setColorAt(i, c.set(colors[i % colors.length]));
  }
  many(balls, bed, true);
}

/** The cushion's outline, from the middle of its underside round to the seat (radius, height): a deep nest. */
const PROFILE = [[0, 0], [0.7, 0], [0.88, 0.02], [0.98, 0.11], [1, 0.24], [0.96, 0.37], [0.86, 0.47], [0.74, 0.49], [0.6, 0.41], [0.42, 0.29], [0.2, 0.23], [0, 0.22]];
/** The crest of its lip. */
const LIP = { r: 0.76, y: 0.488 };
/** How far (rad) past its two sides the front of the cushion runs. */
const PAST = 0.25;
/** How far the cushion stands off the floor (the rug's pile). */
const LIFT = 0.055;

/**
 * His pouf: a big stitched floor cushion he sinks into, on a fluffy rug ringed with woolly pompoms.
 * The cushion is 2 across. Two groups, so each has its own box on the page.
 */
export function pouf(p: Palette, kit: Kit, tufts: number) {
  const bed = new Group();
  kit.contact(bed, 3, 2.9, 0.34, RUG_Z);
  const seat = new Group();
  const cushion = bend(lathe(PROFILE, 144, 56), (v) => {
    const r = Math.hypot(v.x, v.z);
    const a = Math.atan2(v.z, v.x);
    // gathers running from the seat to the seam, and the cloth pulled in at each stitch
    if (v.y > 0.22) v.y += Math.sin(a * 20) * 0.01 * smooth(0.2, 0.6, r) * smooth(1, 0.8, r);
    const pull = 1 + Math.cos(a * 20) * 0.007 * smooth(0.8, 0.98, r);
    v.x *= pull;
    v.z *= pull;
  });
  mesh(cushion, kit.glow(p.oat, 0.3, { roughness: 1, bumpMap: weave(), bumpScale: 0.6 }), 0, LIFT, 0, seat);
  const piping = [[0.985, 0.12], [0.965, 0.37]].map(([r, y]) => {
    const g = new TorusGeometry(r, 0.0135, 8, 144);
    g.rotateX(Math.PI / 2);
    g.translate(0, y + LIFT, 0);
    return g;
  });
  mesh(merge(piping), kit.glow(p.seam, 0.2, { roughness: 1 }), 0, 0, 0, seat);
  bed.add(seat);
  rug(bed, p, kit, tufts);
  return { bed, seat };
}

/**
 * The front of the cushion as an outline on the page (px), for what sits in it to go behind
 * (room-front.ts): up its left side, along its `lip` and down its right side (`top`), then back along its `foot`. `at` projects a point
 * of the pouf's own space.
 */
export function poufFront(at: (x: number, y: number, z: number) => { x: number; y: number }) {
  // a little past the sides, so the lip wraps round him there too
  const N = 60;
  const from = Math.PI + PAST;
  const ring = Array.from({ length: N + 1 }, (_, i) => from - (i / N) * (Math.PI + 2 * PAST));
  // down the cushion's side at each end, so the cut follows its real outline
  const side = (a: number) => PROFILE.filter(([r, y]) => r > LIP.r && y > 0.05).map(([r, y]) => at(Math.cos(a) * r, y + LIFT, Math.sin(a) * r));
  const lip = ring.map((a) => at(Math.cos(a) * LIP.r, LIP.y + LIFT, Math.sin(a) * LIP.r));
  const top = [...side(from), ...lip, ...side(-PAST).reverse()];
  const foot = ring.map((a) => at(Math.cos(a) * 0.98, LIFT, Math.sin(a) * 0.98)).reverse();
  return { top, lip, foot };
}
