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

/** The rug is an oval: its depth as a share of its width, and how far it sits in front of the cushion. */
const OVAL = 0.78;
const RUG_Z = 0.1;
const POMPOMS = 36;

function rug(bed: Group, p: Palette, kit: Kit, tufts: number) {
  const rnd = rng(5);
  const o = new Object3D();
  const c = new Color();
  const cloth = kit.glow(p.rug, 0.34, { roughness: 1 });
  const base = mesh(new CylinderGeometry(1.1, 1.12, 0.03, 72), cloth, 0, 0.015, RUG_Z, bed);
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
    const r = Math.sqrt(0.5 + rnd() * 0.5) * 1.12;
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
    o.position.set(Math.cos(a) * 1.17, 0.058, RUG_Z + Math.sin(a) * 1.17 * OVAL);
    o.scale.setScalar(0.066 + rnd() * 0.008);
    o.rotation.set(rnd() * 6, rnd() * 6, 0);
    o.updateMatrix();
    balls.setMatrixAt(i, o.matrix);
    balls.setColorAt(i, c.set(colors[i % colors.length]));
  }
  many(balls, bed, true);
}

/** His pouf: a stitched floor cushion that gives under him, on a fluffy oval rug ringed with woolly pompoms (2.4 across). */
export function pouf(p: Palette, kit: Kit, tufts: number) {
  const bed = new Group();
  kit.contact(bed, 2.75, 2.2, 0.34, RUG_Z);
  const profile = [[0, 0], [0.62, 0], [0.8, 0.02], [0.9, 0.09], [0.93, 0.16], [0.9, 0.24], [0.8, 0.31], [0.62, 0.35], [0.4, 0.33], [0.2, 0.27], [0, 0.25]];
  const cushion = bend(lathe(profile, 120, 44), (v) => {
    const r = Math.hypot(v.x, v.z);
    const a = Math.atan2(v.z, v.x);
    // gathers running from the middle to the seam, and the cloth pulled in at each stitch
    if (v.y > 0.17) v.y += Math.sin(a * 18) * 0.009 * smooth(0.12, 0.5, r) * smooth(0.95, 0.7, r);
    const pull = 1 + Math.cos(a * 18) * 0.006 * smooth(0.7, 0.92, r);
    v.x *= pull;
    v.z *= pull;
  });
  mesh(cushion, kit.glow(p.oat, 0.3, { roughness: 1, bumpMap: weave(), bumpScale: 0.6 }), 0, 0.055, 0, bed);
  const piping = [0.105, 0.225].map((y) => {
    const g = new TorusGeometry(0.915, 0.0135, 8, 120);
    g.rotateX(Math.PI / 2);
    g.translate(0, y + 0.055, 0);
    return g;
  });
  mesh(merge(piping), kit.glow(p.seam, 0.2, { roughness: 1 }), 0, 0, 0, bed);
  rug(bed, p, kit, tufts);
  return bed;
}
