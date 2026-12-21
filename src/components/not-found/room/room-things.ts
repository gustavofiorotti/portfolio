import {
  BoxGeometry, CanvasTexture, ConeGeometry, CylinderGeometry, DoubleSide, Group, InstancedMesh, LatheGeometry, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, Object3D, PlaneGeometry, SRGBColorSpace, SphereGeometry, TorusGeometry, Vector2, type BufferGeometry, type Material,
} from "three";
import type { Palette } from "./room-palette";

/** The bag's label, in the visitor's language (messages: notFound.bag). */
export type BagLabel = { top: string; name: string; flavor: string; weight: string };
/** The page's font families (next/font), for text painted on textures. */
export type Fonts = { display: string; sans: string; mono: string };

export const std = (color: string, o: Partial<ConstructorParameters<typeof MeshStandardMaterial>[0]> = {}) =>
  new MeshStandardMaterial({ color, roughness: 0.85, ...o });

export function mesh(geo: BufferGeometry, mat: Material | Material[], x: number, y: number, z: number, parent: Object3D, cast = true) {
  const m = new Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = cast;
  parent.add(m);
  return m;
}

export function texture(w: number, h: number, paint: (x: CanvasRenderingContext2D, w: number, h: number) => void) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  if (ctx) paint(ctx, w, h);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

const lathe = (pts: number[][], segments: number) => new LatheGeometry(pts.map(([a, b]) => new Vector2(a, b)), segments);

/** His pouf, a low round floor cushion, on a fluffy round rug ringed with pompoms (2.4 across with them). */
export function pouf(p: Palette) {
  const bed = new Group();
  const soft = (c: string) => std(c, { roughness: 1 });
  // flat underneath, round shoulders, a soft dip on top
  const cushion = mesh(lathe([[0, 0], [0.7, 0], [0.84, 0.03], [0.9, 0.1], [0.9, 0.2], [0.84, 0.27], [0.7, 0.31], [0.35, 0.3], [0, 0.28]], 64), soft(p.oat), 0, 0.05, 0, bed);
  cushion.receiveShadow = true;
  const rug = mesh(new CylinderGeometry(1.12, 1.14, 0.05, 72), soft(p.rug), 0, 0.025, 0.1, bed, false);
  rug.receiveShadow = true;
  rug.scale.z = 0.78;
  const bobbles = [soft(p.yellow), soft(p.rug), soft(p.sky), soft(p.rug)];
  const ball = new SphereGeometry(0.055, 10, 8);
  for (let k = 0; k < 36; k++) {
    const a = (k / 36) * Math.PI * 2;
    mesh(ball, bobbles[k % 4], Math.cos(a) * 1.16, 0.05, 0.1 + Math.sin(a) * 1.16 * 0.78, bed, false);
  }
  const seam = mesh(new TorusGeometry(0.9, 0.018, 8, 96), soft(p.seam), 0, 0.2, 0, bed);
  seam.rotation.x = Math.PI / 2;
  mesh(new SphereGeometry(0.05, 12, 8), soft(p.seam), 0, 0.34, 0, bed).scale.y = 0.4; // the button in the middle
  return bed;
}

/** His bowl (0.84 across), heaped with tokens in his own orange; `spill` adds a few on the floor around it. */
export function bowl(p: Palette, spill: boolean) {
  const g = new Group();
  mesh(lathe([[0.2, 0], [0.34, 0.01], [0.38, 0.05], [0.4, 0.17], [0.36, 0.18], [0.3, 0.06], [0.2, 0.05]], 40), std(p.sky, { roughness: 0.4 }), 0, 0, 0, g);
  const kib = new InstancedMesh(new BoxGeometry(0.075, 0.04, 0.075), std(p.token, { roughness: 0.55 }), 70);
  const o = new Object3D();
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let n = 0;
  for (; n < 62; n++) {
    const r = Math.sqrt(rnd()) * 0.3;
    const a = rnd() * 6.283;
    o.position.set(Math.cos(a) * r, 0.1 + (0.3 - r) * 0.35 + rnd() * 0.03, Math.sin(a) * r);
    o.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3);
    o.updateMatrix();
    kib.setMatrixAt(n, o.matrix);
  }
  for (; n < 70; n++) {
    const a = rnd() * 6.283;
    const r = 0.5 + rnd() * 0.45;
    o.position.set(Math.cos(a) * r, 0.02, Math.sin(a) * r * 0.6 + 0.15);
    o.rotation.set(0, rnd() * 3, 0);
    o.updateMatrix();
    kib.setMatrixAt(n, o.matrix);
  }
  kib.count = spill ? 70 : 62;
  kib.castShadow = true;
  g.add(kib);
  return g;
}

/** The bag of tokens, 1.1 tall, its label facing the visitor. */
export function bag(p: Palette, label: BagLabel, fonts: Fonts, parent: Object3D) {
  const art = texture(512, 720, (x, w) => {
    x.fillStyle = p.token;
    x.fillRect(0, 0, w, 720);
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
  const kraft = std(p.kraft);
  const m = mesh(new BoxGeometry(0.78, 1.1, 0.34), [kraft, kraft, kraft, kraft, new MeshStandardMaterial({ map: art, roughness: 0.8 }), kraft], 0, 0.55, 0, parent);
  m.rotation.set(0, 0.32, 0.06);
  return m;
}

/** A picture in a pale frame, `w` × 0.8 `w` units, with the soft shadow it leaves on the wall behind it. */
export function picture(p: Palette, src: string, w: number) {
  const art = texture(600, 480, (x) => {
    x.fillStyle = p.mat;
    x.fillRect(0, 0, 600, 480);
  });
  const img = new Image();
  img.src = src;
  const ready = img
    .decode()
    .then(() => {
      (art.image as HTMLCanvasElement).getContext("2d")?.drawImage(img, 36, 36, 528, 408);
      art.needsUpdate = true;
    })
    .catch(() => {});
  const edge = std(p.frame, { roughness: 0.6 });
  const frame = new Mesh(new BoxGeometry(w, w * 0.8, 0.05), [edge, edge, edge, edge, new MeshStandardMaterial({ map: art, roughness: 0.7 }), edge]);
  const blur = texture(128, 128, (x, tw, th) => {
    x.filter = "blur(10px)";
    x.fillStyle = p.wallShadow;
    x.fillRect(18, 18, tw - 36, th - 36);
  });
  const shadow = new Mesh(new PlaneGeometry(w * 1.3, w * 0.8 * 1.35), new MeshBasicMaterial({ map: blur, transparent: true, depthWrite: false, fog: false }));
  return { frame, shadow, ready };
}

/** The pendant lamp: a yellow cone shade on a long cord, its bulb dark until the room light is on. */
export function lamp(p: Palette, parent: Object3D) {
  const shadeMat = std(p.yellow, { roughness: 0.5, side: DoubleSide, emissive: p.yellow, emissiveIntensity: 0 });
  const glass = new MeshBasicMaterial({ color: p.bulb });
  const cord = mesh(new CylinderGeometry(0.008, 0.008, 3, 6), std(p.cord), 0, 1.6, 0, parent, false);
  const shade = mesh(new ConeGeometry(0.26, 0.24, 40, 1, true), shadeMat, 0, 0.08, 0, parent, false);
  const bulb = mesh(new SphereGeometry(0.075, 20, 14), glass, 0, -0.03, 0, parent, false);
  return { cord, shade, bulb, shadeMat, glass };
}
