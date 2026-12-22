import {
  BoxGeometry, Color, CylinderGeometry, DoubleSide, ExtrudeGeometry, Group, InstancedMesh, Mesh, MeshBasicMaterial, Object3D, Path, PlaneGeometry,
  Shape, SphereGeometry, Vector3,
} from "three";
import { bend, lathe, many, merge, mesh, rng, smooth, std, texture, unaimed, type Kit } from "./room-kit";
import type { Palette } from "./room-palette";

/** The bag's label, in the visitor's language (messages: notFound.bag). */
export type BagLabel = { top: string; name: string; flavor: string; weight: string };
/** The page's font families (next/font), for text painted on textures. */
export type Fonts = { display: string; sans: string; mono: string };

const HEAPED = 96;
const SPILLED = 8;

/** His bowl (0.82 across): a thick glazed dish heaped with tokens in his own orange; `spill` adds a few on the floor. */
export function bowl(p: Palette, kit: Kit, spill: boolean) {
  const g = new Group();
  kit.contact(g, 1.12, 1.12, 0.5);
  const profile = [
    [0, 0.03], [0.26, 0.03], [0.3, 0], [0.37, 0.005], [0.405, 0.03], [0.41, 0.07], [0.395, 0.13], [0.385, 0.172], // foot and side
    [0.378, 0.19], [0.36, 0.197], [0.342, 0.188], [0.33, 0.15], [0.28, 0.08], [0.16, 0.055], [0, 0.05], // rolled lip and inside
  ];
  mesh(lathe(profile, 72, 60), kit.glow(p.sky, 0.1, { roughness: 0.24 }), 0, 0, 0, g);

  // a token: a cube with its edges rounded off
  const R = 0.24;
  const inner = (n: number) => Math.min(0.5 - R, Math.max(R - 0.5, n));
  const core = new Vector3();
  const token = bend(new BoxGeometry(1, 1, 1, 3, 3, 3), (v) => {
    core.set(inner(v.x), inner(v.y), inner(v.z));
    v.sub(core);
    if (v.lengthSq() > 0) v.setLength(R);
    v.add(core);
  });
  const set = new InstancedMesh(token, kit.glow("white", 0.1, { roughness: 0.5 }, true), HEAPED + SPILLED);
  const o = new Object3D();
  const rnd = rng(7);
  const c = new Color();
  const tone = new Color(p.token);
  for (let i = 0; i < HEAPED + SPILLED; i++) {
    const loose = i >= HEAPED;
    const a = loose ? rnd() * Math.PI * 2 : i * 2.39996;
    const r = loose ? 0.52 + rnd() * 0.42 : Math.sqrt((i + 0.5) / HEAPED) * 0.315;
    const s = 0.92 + rnd() * 0.2;
    if (loose) {
      o.position.set(Math.cos(a) * r, 0.024, Math.sin(a) * r * 0.6 + 0.15);
      o.rotation.set(0, rnd() * 3, 0);
    } else {
      o.position.set(Math.cos(a) * r, 0.155 + 0.105 * (1 - (r / 0.33) ** 2) + rnd() * 0.022, Math.sin(a) * r);
      o.rotation.set((rnd() - 0.5) * 1.5, rnd() * 3, (rnd() - 0.5) * 1.5);
    }
    o.scale.set(0.082 * s, 0.048 * s, 0.082 * s);
    o.updateMatrix();
    set.setMatrixAt(i, o.matrix);
    set.setColorAt(i, c.copy(tone).multiplyScalar(0.86 + rnd() * 0.26));
  }
  set.count = spill ? HEAPED + SPILLED : HEAPED;
  many(set, g, true);
  // what is under the heap, so the dish never shows through it
  const under = std(p.token, { roughness: 0.9 });
  under.color.multiplyScalar(0.55);
  const heap = mesh(new SphereGeometry(0.325, 28, 8, 0, Math.PI * 2, 0, Math.PI / 2), under, 0, 0.13, 0, g);
  heap.castShadow = false;
  heap.scale.y = 0.27;
  return g;
}

/** The bag's front, painted: the label, and the folds of the seal and the foot. */
const bagFront = (p: Palette, label: BagLabel, fonts: Fonts) =>
  texture(1024, 1440, (x) => {
    x.scale(2, 2);
    const w = 512;
    x.fillStyle = p.token;
    x.fillRect(0, 0, w, 720);
    x.fillStyle = p.bagFold;
    x.fillRect(0, 84, w, 2.5);
    x.fillRect(0, 700, w, 2);
    x.fillStyle = p.label;
    x.beginPath();
    x.roundRect(46, 150, w - 92, 420, 28);
    x.fill();
    x.fillStyle = p.labelInk;
    x.textAlign = "center";
    x.font = `600 44px ${fonts.display}`;
    x.fillText(label.top, w / 2, 236);
    x.font = `800 104px ${fonts.display}`;
    x.fillText(label.name, w / 2, 340, w - 120);
    x.font = `500 34px ${fonts.sans}`;
    x.fillText(label.flavor, w / 2, 410, w - 120);
    x.font = `700 64px ${fonts.mono}`;
    x.fillText("200k", w / 2, 516);
    x.fillStyle = p.label;
    x.font = `600 34px ${fonts.sans}`;
    x.fillText(label.weight, w / 2, 640);
  });

/** The bag of tokens, 1.1 tall, standing on its foot: a filled pouch with a crimped, saw-edged seal. */
export function bag(p: Palette, kit: Kit, label: BagLabel, fonts: Fonts) {
  const group = new Group();
  kit.contact(group, 1.15, 0.72, 0.55);
  const pouch = bend(new BoxGeometry(0.78, 1.1, 0.34, 40, 44, 6), (v) => {
    const u = v.x / 0.39; // -1 … 1 across
    const t = (v.y + 0.55) / 1.1; // 0 at the foot, 1 at the top
    const w = v.z / 0.17; // -1 at the back, 1 at the front
    const seal = smooth(0.8, 0.89, t);
    const belly = Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.12)) ** 0.7;
    // full in the middle, closing to the thin seal
    const close = smooth(0.52, 0.89, t);
    const deep = 0.17 * (0.78 + 0.42 * belly * (1 - 0.75 * Math.abs(u) ** 3));
    v.z = w * (deep * (1 - close) + 0.012 * close);
    // creases fanning down from the seal and up from the foot, and the ridges pressed into the seal
    if (Math.abs(w) > 0.9) {
      const top = Math.sin(u * 13 + t * 5) * 0.007 * smooth(0.55, 0.8, t) * (1 - seal);
      const foot = Math.sin(u * 9 - 1) * 0.004 * (1 - smooth(0, 0.2, t));
      v.z += Math.sign(w) * (top + foot + Math.sin(t * 330) * 0.0022 * seal);
    }
    v.x *= 1 - 0.045 * belly * (1 - seal) - 0.02 * (1 - t);
    // the folded sides
    if (Math.abs(u) > 0.99) v.x -= Math.sign(u) * 0.05 * (1 - Math.abs(w)) * smooth(0, 0.25, t) * (1 - seal);
    if (t > 0.999) v.y += Math.abs(((u * 13 + 100) % 1) - 0.5) * 0.03 - 0.008;
  });
  const kraft = kit.glow(p.kraft, 0.08);
  const front = kit.glow("white", 0.3, { map: bagFront(p, label, fonts), roughness: 0.62 });
  mesh(pouch, [kraft, kraft, kraft, kraft, front, kraft], 0, 0.55, 0, group).rotation.x = -0.02;
  group.rotation.y = 0.32;
  return group;
}

const rect = <T extends Path>(s: T, w: number, h: number): T => {
  s.moveTo(-w / 2, -h / 2);
  s.lineTo(w / 2, -h / 2);
  s.lineTo(w / 2, h / 2);
  s.lineTo(-w / 2, h / 2);
  s.closePath();
  return s;
};
/** A flat ring: `w` × `h` with a `iw` × `ih` window. */
const ring = (w: number, h: number, iw: number, ih: number) => {
  const s = rect(new Shape(), w, h);
  s.holes.push(rect(new Path(), iw, ih));
  return s;
};

/**
 * A picture in a moulded frame, `w` × 0.8 `w` units, its print set back behind a mat, with the soft
 * shadow it leaves on the wall behind it. Nothing in it takes or casts the sun's shadow (the soft
 * shadow map draws whatever receives too): a picture must leave none on the floor.
 */
export function picture(p: Palette, kit: Kit, src: string, w: number) {
  const PW = 1056;
  const PH = 816;
  const art = texture(PW, PH, (x) => {
    x.fillStyle = p.mat;
    x.fillRect(0, 0, PW, PH);
  });
  const img = new Image();
  img.src = src;
  const ready = img
    .decode()
    .then(() => {
      const x = (art.image as HTMLCanvasElement).getContext("2d");
      if (!x) return;
      x.drawImage(img, 0, 0, PW, PH);
      // the mat's edge shades the top and the left of the print
      for (const [tx, ty] of [[0, 26], [20, 0]]) {
        const g = x.createLinearGradient(0, 0, tx, ty);
        g.addColorStop(0, p.matShade);
        g.addColorStop(1, "transparent");
        x.fillStyle = g;
        x.fillRect(0, 0, PW, PH);
      }
      art.needsUpdate = true;
    })
    .catch(() => {});
  const h = w * 0.8;
  const b = w * 0.045; // the frame's width
  const frame = new Group();
  const mould = new ExtrudeGeometry(ring(w - b * 0.5, h - b * 0.5, w - b * 2, h - b * 2), {
    depth: 0.035, bevelEnabled: true, bevelThickness: b * 0.32, bevelSize: b * 0.25, bevelSegments: 4,
  });
  mould.translate(0, 0, -0.01);
  mesh(mould, kit.glow(p.frame, 0.34, { roughness: 0.55 }), 0, 0, 0, frame, false);
  const print = { w: w * 0.88, h: h * 0.85 };
  const mat = new ExtrudeGeometry(ring(w - b * 1.6, h - b * 1.6, print.w, print.h), {
    depth: 0.006, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelOffset: -0.004, bevelSegments: 1,
  });
  mesh(mat, kit.glow(p.mat, 0.4), 0, 0, 0.006, frame, false);
  mesh(new PlaneGeometry(print.w, print.h), kit.glow("white", 0.42, { map: art, roughness: 0.6 }), 0, 0, 0.002, frame, false);
  // drawn as the shadow of a square left out of the canvas: Safari has no canvas filter
  const blur = texture(160, 160, (x) => {
    x.shadowColor = p.wallShadow;
    x.shadowBlur = 22;
    x.shadowOffsetX = 400;
    x.fillRect(28 - 400, 28, 104, 104);
  });
  const shadow = unaimed(new Mesh(new PlaneGeometry(w * 1.5, h * 1.55), new MeshBasicMaterial({ map: blur, transparent: true, opacity: 0, depthWrite: false, fog: false })));
  return { frame, shadow, ready };
}

/** The pendant lamp on a long cord: a spun yellow shade with a pale inside, its bulb dark until it is lit (`light`, 0 … 1). */
export function lamp(p: Palette, kit: Kit) {
  const shade = new Group();
  const outside = [[0.026, 0.205], [0.034, 0.196], [0.06, 0.17], [0.13, 0.095], [0.2, 0.02], [0.252, -0.036], [0.262, -0.046], [0.264, -0.053], [0.257, -0.058]];
  const skin = kit.glow(p.yellow, 0.5, { roughness: 0.38 });
  mesh(lathe(outside, 72, 30), skin, 0, 0, 0, shade, false);
  const inside = [[0.257, -0.058], [0.246, -0.046], [0.19, 0.012], [0.12, 0.086], [0.05, 0.16], [0, 0.175]];
  const lining = kit.glow(p.yellow, 0.72, { roughness: 0.7, side: DoubleSide });
  mesh(lathe(inside, 72), lining, 0, 0, 0, shade, false);
  const cord = new CylinderGeometry(0.008, 0.008, 3, 8);
  cord.translate(0, 1.7, 0);
  const cap = lathe([[0, 0.262], [0.012, 0.258], [0.028, 0.236], [0.031, 0.2], [0.031, 0.196]], 28);
  const socket = new CylinderGeometry(0.03, 0.034, 0.07, 24);
  socket.translate(0, 0.085, 0);
  mesh(merge([cord, cap, socket]), std(p.cord, { roughness: 0.5 }), 0, 0, 0, shade, false);
  const glass = new MeshBasicMaterial({ color: p.bulb });
  mesh(lathe([[0, -0.108], [0.03, -0.103], [0.06, -0.078], [0.073, -0.04], [0.066, -0.004], [0.042, 0.032], [0.028, 0.058]], 32, 24), glass, 0, 0, 0, shade, false);
  const off = new Color(p.bulb);
  const on = new Color(p.bulbLit);
  return {
    shade,
    light(v: number) {
      glass.color.lerpColors(off, on, v);
      skin.emissiveIntensity = 0.5 * v;
      lining.emissiveIntensity = 0.72 * v;
    },
  };
}
