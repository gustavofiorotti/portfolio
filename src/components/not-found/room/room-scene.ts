import {
  AmbientLight, Box3, Color, DirectionalLight, Fog, HemisphereLight, MeshLambertMaterial, PerspectiveCamera, Plane, PlaneGeometry, Raycaster,
  Scene, SpotLight, Vector2, Vector3, VSMShadowMap, WebGLRenderer, type Object3D,
} from "three";
import { planRoom, type Box } from "./room-layout";
import type { Palette } from "./room-palette";
import { createKit, mesh, std, texture } from "./room-kit";
import { pouf } from "./room-pouf";
import { bag, bowl, lamp, picture, type BagLabel, type Fonts } from "./room-things";

export type RoomOptions = {
  W: number;
  H: number;
  phone: boolean;
  /** The HTML that must stay clear (page px): the text block and Bobby. */
  text: Box;
  bobby: Box;
  palette: Palette;
  label: BagLabel;
  fonts: Fonts;
  /** The two pictures' files. */
  pictures: readonly [string, string];
};

export type Room = {
  /** Each placed thing's box on the page (px), for checks. */
  boxes: () => Record<string, Box>;
  /** 0 dark … 1 the room light on. */
  setLit: (v: number) => void;
  /** The flashlight: 0 off … 1 on. */
  setBeam: (v: number) => void;
  /** Points the flashlight at a page px. */
  aim: (x: number, y: number) => void;
  /** The lamp's shade as drawn (page px): its middle, its radius, and whether it is in the picture. */
  lamp: () => { x: number; y: number; r: number; shown: boolean };
  /** Draws a frame if anything changed. */
  render: () => void;
  dispose: () => void;
};

/** The rug's tufts: fewer on a phone, where it is small. */
const TUFTS = 3800;
const TUFTS_PHONE = 2200;

const nextFrame = () => new Promise((ok) => requestAnimationFrame(ok));

/**
 * Bobby's room: a small 3D room behind the 404, white and soft. A seamless floor running into a
 * gradient backdrop (no corner anywhere), his low pouf on a fluffy rug, his bowl of tokens and the bag
 * they come in, a pendant lamp and two pictures of him with Gufi. In the dark only the flashlight
 * lights it (the page's veil shows just its circle); with the room light on it is evenly bright.
 *
 * It is made a thing per frame and drawn on its canvas before that is on the page, so the shaders, the
 * shapes and the textures never come all in one frame (a visible hitch on a phone).
 */
export async function mountRoom(canvas: HTMLCanvasElement, o: RoomOptions): Promise<Room> {
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: "low-power" });
  try {
    return await build(renderer, o);
  } catch (e) {
    // a room that failed half way still holds a WebGL context: give it back
    renderer.dispose();
    renderer.forceContextLoss();
    throw e;
  }
}

async function build(renderer: WebGLRenderer, o: RoomOptions): Promise<Room> {
  const { W, H, phone, palette: p } = o;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setSize(W, H, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = VSMShadowMap;
  // nothing in the room moves: its shadows are drawn once, not on every frame of the flashlight
  renderer.shadowMap.autoUpdate = false;
  const scene = new Scene();
  scene.background = new Color(p.night);
  const camera = new PerspectiveCamera(phone ? 58 : 45, W / H, 0.1, 60);
  camera.position.set(0, 1.6, 5);
  camera.lookAt(0, 1.4, -3);
  camera.updateMatrixWorld();

  // the floor runs into the backdrop through fog, so there is no corner anywhere
  scene.fog = new Fog(new Color(p.horizon), 7, 22);
  const backTex = texture(4, 256, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, p.wall);
    g.addColorStop(0.62, p.horizon);
    g.addColorStop(1, p.horizon);
    x.fillStyle = g;
    x.fillRect(0, 0, w, h);
  });
  // lit like the rest, so the flashlight reaches it; it also glows a little with the room light on
  const back = new MeshLambertMaterial({ map: backTex, emissiveMap: backTex, emissive: new Color(0, 0, 0), fog: false });
  back.color.setScalar(0.9);
  mesh(new PlaneGeometry(80, 30), back, 0, 13, -16, scene, false);
  // the floor glows a little when lit too, so it stays an even off-white to the back
  const floorMat = std(p.floor, { roughness: 0.95, emissive: p.floor, emissiveIntensity: 0 });
  const floor = mesh(new PlaneGeometry(80, 40), floorMat, 0, 0, -4, scene, false);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;

  // a page point on the floor or on a wall plane, and world units per page px there
  const ray = new Raycaster();
  const ndc = new Vector2();
  const onPlane = (px: number, py: number, plane: Plane) => {
    ndc.set((px / W) * 2 - 1, -(py / H) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    return ray.ray.intersectPlane(plane, new Vector3());
  };
  const FLOOR = new Plane(new Vector3(0, 1, 0), 0);
  const WALL = new Plane(new Vector3(0, 0, 1), 3);
  const sizeAt = (px: number, py: number, plane: Plane) => {
    const a = onPlane(px, py, plane);
    const b = onPlane(px + 100, py, plane);
    return a && b ? a.distanceTo(b) / 100 : 0.01;
  };

  const plan = planRoom(o);
  const kit = createKit(p.contact);
  const named: Record<string, Object3D> = {};
  const place = (obj: Object3D, px: number, py: number) => {
    const at = onPlane(px, py, FLOOR);
    if (at) obj.position.copy(at);
    scene.add(obj);
    return obj;
  };

  const bed = (named.pouf = place(pouf(p, kit, Math.min(W, H) < 600 ? TUFTS_PHONE : TUFTS), plan.bed.x, plan.bed.y));
  const bs = ((plan.bed.w / 2) * sizeAt(plan.bed.x, plan.bed.y, FLOOR)) / 1.2;
  bed.scale.setScalar(bs);
  bed.position.z -= 0.3 * bs;
  await nextFrame();

  const dish = (named.bowl = place(bowl(p, kit, plan.bowl.half === null), plan.bowl.x, plan.bowl.y));
  if (plan.bowl.half !== null) dish.scale.setScalar(Math.min(1, (plan.bowl.half * sizeAt(plan.bowl.x, plan.bowl.y, FLOOR)) / 0.42));
  await nextFrame();

  if (plan.bag) {
    const { x, y, h } = plan.bag;
    const b = (named.bag = bag(p, kit, o.label, o.fonts));
    scene.add(b);
    const at = onPlane(x, y, FLOOR) ?? new Vector3(-3, 0, -2);
    if (h === null) b.position.set(at.x, 0, Math.min(at.z, -1.9));
    else {
      const sc = (h * sizeAt(x, y, FLOOR)) / 1.1;
      b.scale.setScalar(sc);
      b.position.set(at.x, 0, at.z);
    }
    await nextFrame();
  }

  // the pictures hang on the wall, so they shade only the wall (no shadow on the floor in front)
  const wallShadows: { opacity: number }[] = [];
  const pending: Promise<void>[] = [];
  for (const f of plan.frames) {
    const at = onPlane(f.x, f.y, WALL);
    if (!at) continue;
    const w = f.w * sizeAt(f.x, f.y, WALL);
    const pic = picture(p, kit, o.pictures[f.which], w);
    pic.frame.position.set(at.x, at.y, -2.97);
    pic.shadow.position.set(at.x + w * 0.03, at.y - w * 0.06, -3.0);
    scene.add(pic.frame, pic.shadow);
    named[`frame${f.which}`] = pic.frame;
    wallShadows.push(pic.shadow.material);
    pending.push(pic.ready);
  }

  const lampAt = onPlane(plan.lamp.x, plan.lamp.y, new Plane(new Vector3(0, 0, 1), 1.2)) ?? new Vector3(-2.6, 3.4, -1.2);
  const pendant = lamp(p, kit);
  pendant.shade.position.copy(lampAt);
  if (plan.lamp.shown) scene.add((named.lamp = pendant.shade));

  // lit: the whole room, evenly (sky + a soft front light casting the shadows) and the lamp's warm
  // pool. Dark: nothing but the flashlight, from the viewer's eye, with no fall-off
  const hemi = new HemisphereLight(p.daylight, p.groundLight, 0);
  const fill = new AmbientLight(p.daylight, 0);
  const sun = new DirectionalLight(p.sun, 0);
  sun.position.set(-1.5, 9, 5);
  sun.target.position.set(0, 0, -1.5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.radius = 14;
  sun.shadow.blurSamples = 16;
  sun.shadow.bias = -0.0005;
  sun.shadow.intensity = 0.45;
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 7, bottom: -4, near: 1, far: 24 });
  sun.shadow.camera.updateProjectionMatrix();
  const spot = new SpotLight(p.lamp, 0, 0, 1.0, 1, 1.4);
  spot.position.copy(lampAt);
  spot.target.position.set(lampAt.x, 0, lampAt.z + 1.5);
  const torch = new SpotLight(p.torch, 0, 0, 0.26, 0.5, 0);
  torch.position.copy(camera.position);
  scene.add(hemi, fill, sun, sun.target, spot, spot.target, torch, torch.target);

  let lit = 0;
  let beam = 0;
  let dirty = true;
  // the prints may come after the room: drawn with the next frame
  void Promise.all(pending).then(() => {
    dirty = true;
  });
  const bulbOff = new Color(p.bulb);
  const bulbOn = new Color(p.bulbLit);

  const draw = () => {
    // with the flashlight on in the dark, a soft light everywhere too: the veil lets only the beam's
    // circle through, and nothing in it (the grazing far floor) is left black
    const glow = (1 - lit) * beam;
    hemi.intensity = lit * 0.85 + glow * 0.45;
    fill.intensity = lit * 0.3 + glow * 0.3;
    sun.intensity = lit * 0.9;
    spot.intensity = lit * 8;
    torch.intensity = glow * 2.6;
    for (const m of wallShadows) m.opacity = lit;
    back.emissive.setScalar(lit * 0.56);
    floorMat.emissiveIntensity = lit * 0.3;
    pendant.glass.color.copy(lit > 0.5 ? bulbOn : bulbOff);
    kit.light(lit, glow);
    renderer.render(scene, camera);
  };

  // the first drawing, a thing per frame (see mountRoom): the shaders first, in the background where the
  // browser can, then each thing's shapes and textures
  const things = Object.values(named);
  await renderer.compileAsync(scene, camera);
  for (const t of things) t.visible = false;
  for (const t of [null, ...things]) {
    if (t) t.visible = true;
    renderer.shadowMap.needsUpdate = true;
    await nextFrame();
    draw();
  }

  return {
    boxes() {
      const out: Record<string, Box> = {};
      const v = new Vector3();
      const b = new Box3();
      for (const [k, obj] of Object.entries(named)) {
        const box = { l: Infinity, r: -Infinity, t: Infinity, b: -Infinity };
        for (const part of obj.children) {
          // the soft dark around its foot is floor, not the thing
          if (part.name === "contact") continue;
          b.setFromObject(part);
          for (let i = 0; i < 8; i++) {
            v.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).project(camera);
            const x = ((v.x + 1) / 2) * W;
            const y = ((1 - v.y) / 2) * H;
            box.l = Math.min(box.l, x);
            box.r = Math.max(box.r, x);
            box.t = Math.min(box.t, y);
            box.b = Math.max(box.b, y);
          }
        }
        out[k] = box;
      }
      return out;
    },
    lamp() {
      // the middle of the shade as drawn: the open cone (0.24 tall, its middle at +0.08) shows its rim and
      // inside to the camera, so its painted area centres a little below the solid's middle (measured)
      const at = (x: number, y: number) => {
        const v = new Vector3(lampAt.x + x, lampAt.y + y, lampAt.z).project(camera);
        return { x: ((v.x + 1) / 2) * W, y: ((1 - v.y) / 2) * H };
      };
      const mid = at(0, 0.02);
      const rim = at(0.26, 0.02);
      return { x: mid.x, y: mid.y, r: Math.abs(rim.x - mid.x), shown: plan.lamp.shown };
    },
    setLit(v) {
      if (v === lit) return;
      lit = v;
      dirty = true;
    },
    setBeam(v) {
      if (v === beam) return;
      beam = v;
      dirty = true;
    },
    aim(px, py) {
      // whatever the beam really meets first: a thing, the floor, the far wall. The small things (tufts,
      // pompoms, tokens, contact shadows) are left out of it (unaimed, room-kit.ts)
      ndc.set((px / W) * 2 - 1, -(py / H) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      const hit = ray.intersectObjects(scene.children, true)[0];
      const q = hit ? hit.point : (onPlane(px, py, FLOOR) ?? onPlane(px, py, WALL));
      if (q && !torch.target.position.equals(q)) {
        torch.target.position.copy(q);
        torch.target.updateMatrixWorld();
        dirty = true;
      }
    },
    render() {
      if (!dirty) return;
      dirty = false;
      draw();
    },
    dispose() {
      for (const light of [hemi, fill, sun, spot, torch]) light.dispose();
      type Disposable = { dispose(): void };
      type Mat = Disposable & { map?: Disposable | null; bumpMap?: Disposable | null };
      scene.traverse((obj) => {
        const m = obj as Object3D & { geometry?: Disposable; material?: Mat | Mat[]; dispose?: () => void };
        m.geometry?.dispose();
        m.dispose?.(); // the instanced ones' own buffers
        for (const mat of [m.material ?? []].flat()) {
          mat.map?.dispose();
          mat.bumpMap?.dispose();
          mat.dispose();
        }
      });
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
