import {
  BufferGeometry, CanvasTexture, CatmullRomCurve3, Color, Float32BufferAttribute, LatheGeometry, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  PlaneGeometry, SRGBColorSpace, Vector2, Vector3, type InstancedMesh, type Material, type Object3D,
} from "three";

/** What the room's things are made with: meshes, painted textures, bent shapes and their shared light. */

type Standard = NonNullable<ConstructorParameters<typeof MeshStandardMaterial>[0]>;

export const std = (color: string, o: Standard = {}) => new MeshStandardMaterial({ color, roughness: 0.85, ...o });

/** For things too small to aim at: the flashlight's ray goes through them (3,800 tufts would be tried one by one). */
export const unaimed = <T extends Object3D>(o: T): T => {
  o.raycast = () => {};
  return o;
};

export function mesh(geo: BufferGeometry, mat: Material | Material[], x: number, y: number, z: number, parent: Object3D, shadows = true) {
  const m = new Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = shadows;
  parent.add(m);
  return m;
}

/** A small set of the same thing in one draw call. */
export function many<T extends InstancedMesh>(set: T, parent: Object3D, cast: boolean): T {
  set.castShadow = cast;
  set.receiveShadow = true;
  set.frustumCulled = false;
  parent.add(unaimed(set));
  return set;
}

/** A canvas painted by hand. `data`: its values are heights or a mask, not colours. */
export function texture(w: number, h: number, paint: (x: CanvasRenderingContext2D, w: number, h: number) => void, data = false) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  if (ctx) paint(ctx, w, h);
  const t = new CanvasTexture(c);
  if (!data) t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** The same random numbers every time (0 … 1). */
export function rng(seed: number) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

export const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** A profile turned around the vertical axis; `curve` points smooth it first. */
export function lathe(profile: number[][], segments: number, curve = 0) {
  let pts = profile.map(([r, y]) => new Vector2(r, y));
  if (curve) {
    const line = new CatmullRomCurve3(profile.map(([r, y]) => new Vector3(r, y, 0)), false, "centripetal");
    pts = line.getPoints(curve).map((v) => new Vector2(Math.max(0, v.x), v.y));
  }
  return new LatheGeometry(pts, segments);
}

/** Moves every vertex of a geometry, then works out its light again. */
export function bend<T extends BufferGeometry>(g: T, move: (v: Vector3) => void): T {
  const p = g.getAttribute("position");
  const v = new Vector3();
  for (let i = 0; i < p.count; i++) {
    move(v.fromBufferAttribute(p, i));
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}

/** Several shapes in one, so a thing in one colour is one draw call (positions and normals only). */
export function merge(parts: BufferGeometry[]) {
  const flat = parts.map((g) => (g.index ? g.toNonIndexed() : g));
  const join = (name: string) => {
    const arrays = flat.map((g) => g.getAttribute(name).array);
    const out = new Float32Array(arrays.reduce((n, a) => n + a.length, 0));
    let at = 0;
    for (const a of arrays) {
      out.set(a, at);
      at += a.length;
    }
    return new Float32BufferAttribute(out, 3);
  };
  const g = new BufferGeometry();
  g.setAttribute("position", join("position"));
  g.setAttribute("normal", join("normal"));
  for (const part of [...parts, ...flat]) part.dispose();
  return g;
}

/** Things in several colours give back their own one, not white (three's emissive ignores instance colours). */
const ownGlow = (m: MeshStandardMaterial) => {
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n totalEmissiveRadiance *= vColor.rgb;");
  };
  // three shares compiled programs by this key, not by what onBeforeCompile wrote
  m.customProgramCacheKey = () => "own-glow";
  return m;
};

/** One room's materials and contact shadows that follow its light. */
export type Kit = ReturnType<typeof createKit>;

export function createKit(shade: string) {
  const glowing: { m: MeshStandardMaterial; k: number }[] = [];
  const contacts: { m: MeshBasicMaterial; k: number }[] = [];
  // a round soft mask, shared by every contact shadow of the room
  const blob = texture(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (const [at, a] of [[0, 1], [0.55, 0.78], [0.8, 0.22], [1, 0]]) g.addColorStop(at, `rgb(255 255 255 / ${a})`);
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  });
  return {
    /** A material that gives back a little (`k`) of the room's light when it is on, as the floor does. */
    glow(color: string, k: number, o: Standard = {}, instanced = false) {
      const m = std(color, { ...o, emissive: o.map ? new Color(1, 1, 1) : color, emissiveMap: o.map ?? null, emissiveIntensity: 0 });
      glowing.push({ m, k });
      return instanced ? ownGlow(m) : m;
    },
    /** The dark a thing leaves right where it touches the floor (a shadow map this soft loses it). */
    contact(parent: Object3D, w: number, d: number, k: number, z = 0) {
      const m = new MeshBasicMaterial({ color: shade, map: blob, transparent: true, opacity: 0, depthWrite: false, fog: false });
      const spot = unaimed(mesh(new PlaneGeometry(w, d), m, 0, 0.004, z, parent, false));
      spot.name = "contact";
      spot.rotation.x = -Math.PI / 2;
      contacts.push({ m, k });
    },
    /** `lit`: the room light; `beam`: the flashlight in the dark (both 0 … 1). */
    light(lit: number, beam: number) {
      for (const { m, k } of contacts) m.opacity = k * Math.min(1, lit + beam * 0.8);
      for (const { m, k } of glowing) m.emissiveIntensity = k * lit;
    },
  };
}
