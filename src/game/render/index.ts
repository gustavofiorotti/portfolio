import * as THREE from "three";
import type { CreateRenderer, GameView, GufiView, Spot } from "../core/types";
import { LAMPS, airUniforms } from "./air";
import { ARRIVAL, flight, flightHome, LOGO_FACE } from "./arrival";
import { Cable } from "./cable";
import { extrasOf } from "./cast";
import { lightReturns } from "./ending";
import { Aura } from "./aura";
import { homecoming, PageSwitch } from "./page-switch";
import { aim, follow, newCamera, newRig, onScreen } from "./camera";
import { Character } from "./character";
import { Circuits } from "./circuits";
import { Sign } from "./sign";
import { buildCookie, buildNoise } from "./cookie";
import { Cursors } from "./cursors";
import { DarkFront } from "./dark-front";
import { Drafts } from "./drafts";
import { blink, moveFace, newFace } from "./face";
import { foreground } from "./foreground";
import { frightened, movePose, newPose } from "./gufi-motion";
import { Fans, Lifts } from "./machines";
import { Crumbles, Doors, Rollers } from "./mechanisms";
import { newPace, pace } from "./pace";
import { outlineMaterial } from "./outlines";
import { Puffs, motes } from "./particles";
import { halo, Boxes, Meal, Tokens } from "./props";
import { buildScenery } from "./scenery";
import { BOWL, CUSHION_TOP, LAMP } from "./scenery/bobby-corner";
import { ShadowMap } from "./shadow";
import { Sparks } from "./sparks";
import { ease } from "./spring";
import { gazeAt, interestOf } from "./attention";
import { Curtain } from "./curtain";
import { causeOf, dying, type Cause } from "./dying";
import { glimpseAt, WALK_Z, walkOf } from "./glimpse";
import { moodAt, newMood } from "./themes";
import { Veils } from "./veils";
import { watcherEyes } from "./watchers";
import { backdrop, worldMaterial } from "./world-material";

const QUALITY = {
  low: { light: true, steps: 6, shadow: 1024, gufi: 2200, bobby: 2200, hand: 260, motes: 70 },
  high: { light: false, steps: 9, shadow: 2048, gufi: 3600, bobby: 4200, hand: 500, motes: 160 },
};

const EMBER = new THREE.Color("#ff8a3a");
const HIS = new THREE.Color("#ffdcc4");
const ARC = new THREE.Color("#8fc0ff");
const WARM = new THREE.Color("#ffb066");

/** What the light that came back adds to the haze. */
const RETURNED = new THREE.Color("#ffdcb0");

/** Longest stretch of work between two breaths while it prepares. */
const SLICE_MS = 5;

/** Gufi's drawn diameter, fur included, in meters. */
const GUFI_SIZE = 1;

type Lamp = { x: number; y: number; z: number; reach: number; color: THREE.Color; power: number };

/** Draws the game's state (core/types.ts) and decides nothing about it. */
export const createRenderer: CreateRenderer = (canvas, level, { quality, reducedMotion: still }) => {
  const q = QUALITY[quality];
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, stencil: false, powerPreference: "high-performance" });
  renderer.setClearColor(0x000000);
  const scene = new THREE.Scene();
  scene.matrixWorldAutoUpdate = true;
  const camera = newCamera();
  const shadow = new ShadowMap(q.shadow);
  const cookie = buildCookie(level);
  const noise = buildNoise();
  const air = airUniforms(cookie, noise, shadow.texture);
  const world = worldMaterial(air, q.steps);
  const wall = backdrop(air, q.steps);
  const chalk = outlineMaterial(air);
  const scenery = buildScenery(level, world, chalk, q.light);
  const boxes = new Boxes(level, world);
  const tokens = new Tokens(level, world, air);
  const meal = new Meal(new THREE.Vector3(level.bobby.x + BOWL.dx, level.bobby.y, BOWL.z), level.tokens.length, world);
  const puffs = new Puffs(air);
  const sparks = new Sparks(level, world, air);
  const crumbles = new Crumbles(level, world);
  const doors = new Doors(level, world, air);
  const rollers = new Rollers(level, world);
  const fans = new Fans(level, world, air);
  const lifts = new Lifts(level, world);
  const circuits = new Circuits(level, world, air);
  const sign = new Sign(level, world, air, boxes.zero);
  const veils = new Veils(level, air, q.light);
  const cable = new Cable(level, air);
  const pageSwitch = new PageSwitch(level, world, air);
  const cursors = new Cursors(level, world);
  const drafts = new Drafts(level, air, Math.round(q.bobby * 0.45), q.light);
  const dust = motes(air, q.motes);
  const hanging = foreground(level, air);
  const front = hanging.mesh;
  let eyes: ReturnType<typeof watcherEyes> | null = null;
  let over = false;
  let returning: THREE.Vector3 | null = null;
  // the same two characters as on the site, colours and eyes included
  const gufi = new Character(air, { color: "#C41E1A", rim: "#7A0E0A", eyes: "#FAFAF9", eyeGlow: 0.5, strands: q.gufi, height: GUFI_SIZE, seed: 21, fill: 0.55, bends: q.light ? 4 : undefined });
  const bobby = new Character(air, { color: "#D97757", eyes: "#1d1411", eyeGlow: 0, strands: q.bobby, height: 1.35, seed: 7, fill: 0.3, bends: q.light ? 3 : undefined });
  const hands = [bobby.hand(q.hand, 13), bobby.hand(q.hand, 11)];
  scene.add(scenery.group, scenery.outlines, boxes.group, tokens.group, meal.group, sparks.group, crumbles.group, doors.group, rollers.group, fans.group, lifts.group, circuits.group, sign.group, veils.group, cable.group, pageSwitch.group, cursors.group, drafts.group, gufi.group, bobby.group, wall, dust, puffs.points, front);

  const mood = newMood();
  const rig = newRig();
  const pose = newPose();
  const face = newFace();
  const bobbyFace = newFace();
  const g: GufiView = { x: 0, y: 0, vx: 0, vy: 0, facing: 1, grounded: true, landSpeed: 0, sinceLand: 9, pushing: false, mood: "calm", dead: false };
  const lamps: Lamp[] = [];
  let respawns = -1;
  let time = 0;
  let sinceLand = 0;
  /** His death, while it lasts: what got him, for how long, and how fast he was falling. */
  let fate: { cause: Cause; t: number; speed: number } | null = null;
  let falling = 0;
  let charge = 0;
  /** A phone held sideways: everything a bit closer. */
  let small = false;
  let warm = false;
  let party = 0;
  const dark = new DarkFront();
  const front3 = new THREE.Vector3();
  /** The opening: set by `arrive` right before each `draw`, and the thud he lands with. */
  let arriving: { from: Spot; seconds: number; left?: number } | null = null;
  let touchdown = false;
  const hung = new THREE.Vector3();
  const aura = new Aura();
  // the aura lies between everything behind him and him
  gufi.group.traverse((o) => (o.renderOrder = o.renderOrder ? 6.5 : 6));
  const curtain = new Curtain(still);
  const jolt = halo(air, "#7fb4ff", 2.4);
  scene.add(aura.mesh, curtain.group, jolt);
  const speed = newPace();
  const size = { width: 1, height: 1, dpr: 1 };

  const fit = () => {
    renderer.setPixelRatio(size.dpr * speed.scale);
    renderer.setSize(size.width, size.height, false);
    renderer.getDrawingBufferSize(air.uView.value);
    // point sizes are given in meters: this turns them into pixels at distance 1
    const pixel = air.uView.value.y / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
    dust.material.uniforms.uPixel.value = pixel;
    puffs.points.material.uniforms.uPixel.value = pixel;
  };

  // Everything slow happens before the game shows: building the scenery, painting its light, compiling
  // the shaders and sending it all to the GPU. Found out as it comes into view, each was a visible hitch
  const pieces: (() => void)[] = [
    ...scenery.pieces,
    () => {
      eyes = watcherEyes(scenery.watchers, air);
      scene.add(eyes);
    },
    ...cookie.pieces.map((paint) => () => renderer.initTexture(paint())),
    () => renderer.initTexture(noise),
  ];
  /** Draws one thing, in view or not, on a single pixel: enough for the GPU to have it. */
  const send = (o: THREE.Object3D) => {
    const { visible, frustumCulled } = o;
    o.visible = true;
    o.frustumCulled = false;
    renderer.setScissorTest(true);
    renderer.setScissor(0, 0, 1, 1);
    renderer.render(o, camera);
    renderer.setScissorTest(false);
    o.visible = visible;
    o.frustumCulled = frustumCulled;
  };
  const drawables = () => {
    const all: THREE.Object3D[] = [];
    scene.traverse((o) => void ((o as THREE.Mesh).geometry && all.push(o)));
    return all;
  };
  const castOnce = () => shadow.draw(renderer, scene, 0, 1, moodAt(level.sections, 0, mood).dir, air.uShadowMat.value);

  /** All of it at once: only when the game is asked to draw before `prepare` is through. */
  const warmUp = () => {
    warm = true;
    while (pieces.length) pieces.shift()!();
    scene.updateMatrixWorld();
    // first of all: until it is drawn once, what reads the shadow map has none to read
    castOnce();
    drawables().forEach(send);
  };

  let preparing: Promise<void> | null = null;
  /** The same, a few milliseconds at a time, so the page keeps moving meanwhile. */
  const prepare = async () => {
    // a message and not a timer: browsers hold timers back to one a second when they think nobody is looking
    const { port1, port2 } = new MessageChannel();
    const breathe = () =>
      new Promise<void>((next) => {
        port1.onmessage = () => next();
        port2.postMessage(0);
      });
    let slices = 0;
    const spread = async (jobs: (() => void)[]) => {
      let from = performance.now();
      while (jobs.length && !over) {
        jobs.shift()!();
        if (performance.now() - from < SLICE_MS) continue;
        await breathe();
        // and every few of them, a real frame for the page
        if (++slices % 3 === 0) await Promise.race([new Promise(requestAnimationFrame), new Promise((next) => setTimeout(next, 60))]);
        from = performance.now();
      }
    };
    await breathe();
    await spread(pieces);
    if (over || warm) return;
    await renderer.compileAsync(scene, camera);
    if (over || warm) return;
    scene.updateMatrixWorld();
    await spread([castOnce, ...drawables().map((o) => () => send(o))]);
    warm = true;
  };

  /** `joy` 0..1, by the kibble he got: from a grateful nod to jumping with his arms up. */
  const placeBobby = (state: "sad" | "eating" | "happy", joy: number, dt: number) => {
    const { x, y } = level.bobby;
    const beat = still ? 0 : 1;
    const slow = Math.sin(time * 1.3) * 0.014 * beat;
    const pace = 3.6 + joy * 2.4;
    const hop = state === "happy" ? Math.abs(Math.sin(time * pace)) * (0.02 + joy * 0.36) * beat : 0;
    const chew = state === "eating" ? Math.sin(time * 15) * 0.03 * beat : 0;
    const droop = state === "sad" ? 0.94 : 1;
    // sad: turned to the empty bowl, head down; the others: towards who came
    const yaw = state === "sad" ? -0.45 : -0.3 + (state === "happy" ? Math.sin(time * pace) * 0.3 * joy * beat : 0);
    const lean = state === "eating" ? -0.14 + chew : state === "sad" ? -0.07 : 0;
    bobby.pose(x, y + CUSHION_TOP - 0.1, hop, droop + slow + (state === "happy" ? hop * 0.5 : chew), yaw, lean, 0, state === "happy" ? -hop * 2 : 0);
    bobby.gaze.rotation.x = ease(bobby.gaze.rotation.x, state === "sad" ? 0.2 : state === "eating" ? 0.24 : 0, 5, dt);
    moveFace(bobbyFace, state === "happy" && joy === 0 ? "calm" : state, dt);
    bobby.face(bobbyFace, blink(time, 4));
    hands.forEach((h, i) => {
      const side = i ? 1 : -1;
      const [hx, hy, hz] = state === "happy" ? [side * (0.74 + joy * 0.3), -0.62 + joy * 1.15 + Math.sin(time * pace * 2 + i) * 0.17 * joy * beat, 0.5 - joy * 0.2] : state === "eating" ? [side * 0.36, -0.34 + Math.sin(time * 15 + i * Math.PI) * 0.09 * beat, 0.98] : [side * 0.72, -0.72, 0.62];
      h.position.set(ease(h.position.x, hx, 9, dt), ease(h.position.y, hy, 9, dt), ease(h.position.z, hz, 9, dt));
    });
  };

  let ride = 0;
  let turning = 1;
  /** Seconds since the light got back to the page, or -1. */
  let arrivedAt = -1;
  // seen once from afar, long before the end: something orange, going away
  const glimpse = extrasOf(level, "bobby-far")[0];
  const farFace = newFace();
  let since = -1;
  const glimpseBobby = (x: number, y: number, dt: number) => {
    if (!glimpse || still || Math.abs(x - glimpse.x) > 40) return;
    if (since >= 0 || (Math.abs(x - glimpse.x) < 2.5 && Math.abs(y - glimpse.y) < 3)) since = Math.max(0, since) + dt;
    const p = glimpseAt(since, time);
    if (!p.seen) return;
    const at = walkOf(glimpse);
    bobby.pose(at.x + p.x, at.y, p.hop, 0.96 + p.hop * 0.2, p.yaw, p.lean, p.x > 0 ? -0.4 : 0, -p.hop);
    bobby.group.position.z = WALK_Z;
    bobby.gaze.rotation.x = 0;
    moveFace(farFace, p.scared ? "scared" : "calm", dt);
    bobby.face(farFace, blink(time, 4));
  };

  const lightLamps = (state: "sad" | "eating" | "happy", joy: number) => {
    lamps.length = 0;
    for (const f of scenery.glows) {
      const pulse = still ? 0.8 : 0.62 + 0.38 * Math.sin(time * 1.9 + f.x) + (Math.sin(time * 23 + f.x) > 0.93 ? -0.3 : 0);
      lamps.push({ x: f.x, y: f.y, z: f.z, reach: 6.5, color: EMBER, power: 1.9 * pulse });
    }
    for (const s of sparks.lamps) if (s.power > 0.02) lamps.push({ x: s.position.x, y: s.position.y, z: s.position.z, reach: 6, color: ARC, power: s.power * 3.4 });
    if (charge > 0) lamps.push({ x: gufi.center.x, y: gufi.center.y + 0.3, z: 1.1, reach: 4.5, color: ARC, power: charge * 5 });
    const near = tokens.nearest(gufi.center.x);
    if (near) lamps.push({ x: near.x, y: near.y, z: 0.5, reach: 1.9, color: EMBER, power: 0.5 });
    // the bit of light that came down with him, given back as the place wakes up
    const carried = 1 - THREE.MathUtils.smoothstep(air.uLight.value, 0.25, 0.95);
    if (carried > 0) lamps.push({ x: gufi.center.x + 0.15, y: gufi.center.y + 0.75, z: gufi.group.position.z + 0.9, reach: 3.4, color: HIS, power: 1.5 * carried });
    lamps.push({ x: level.bobby.x + LAMP.dx, y: level.bobby.y + LAMP.y - 0.5, z: LAMP.z + 0.9, reach: 8.5, color: WARM, power: state === "sad" ? 1.5 : 1.9 + joy * 1.5 });
    for (const c of cable.lamps) if (c.power > 0.02) lamps.push({ x: c.position.x, y: c.position.y, z: c.position.z, reach: 5, color: ARC, power: c.power * 2.2 });
    if (returning) lamps.push({ x: returning.x, y: returning.y, z: returning.z + 1, reach: 9, color: EMBER, power: 3 });
    for (const f of fans.lamps) lamps.push({ x: f.position.x, y: f.position.y, z: f.position.z, reach: 4.5, color: EMBER, power: f.power * 1.5 });
    for (const s of circuits.lamps) lamps.push({ x: s.position.x, y: s.position.y, z: s.position.z, reach: 3.2, color: s.color, power: s.power });
    for (const s of sign.lamps) if (s.power > 0.02) lamps.push({ x: s.position.x, y: s.position.y, z: s.position.z, reach: 6, color: WARM, power: s.power * 1.6 });
    for (const d of doors.lamps) if (d.power > 0.02) lamps.push({ x: d.position.x, y: d.position.y, z: d.position.z, reach: 6, color: WARM, power: d.power * 2 });
    // the dark puts them out as it goes by; the ones it is about to reach sputter
    if (dark.power > 0) for (const l of lamps) {
      const d = l.x - dark.x;
      l.power *= THREE.MathUtils.lerp(1, d < 0 ? 0 : d < 5 && !still && Math.sin(time * 47 + l.x) > 0.1 ? 0.35 : 1, dark.power);
    }
    lamps.sort((a, b) => Math.abs(a.x - rig.x) - Math.abs(b.x - rig.x));
    for (let i = 0; i < LAMPS; i++) {
      const l = lamps[i];
      if (l) air.uLampPos.value[i].set(l.x, l.y, l.z, l.reach);
      if (l) air.uLampColor.value[i].copy(l.color).multiplyScalar(l.power);
      else air.uLampColor.value[i].setRGB(0, 0, 0);
    }
  };

  /** Deep enough towards the lens to be in front of all the scenery. */
  const FRONT = 8;
  /** Puts him where the opening has him now, between the logo and the pose the game just gave him. */
  const hang = (from: Spot, seconds: number, left?: number) => {
    const to = onScreen(camera, g.x, g.y, GUFI_SIZE, size.width, size.height);
    const f = left === undefined ? flight(from, to, seconds) : flightHome(from, to, left);
    const z = FRONT * (1 - f.turn);
    hung.set((f.x / size.width) * 2 - 1, 1 - (f.y / size.height) * 2, 0.5).unproject(camera).sub(camera.position);
    hung.multiplyScalar((z - camera.position.z) / hung.z).add(camera.position);
    const deep = -front3.copy(hung).applyMatrix4(camera.matrixWorldInverse).z;
    const meters = (f.size * 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * deep) / size.height;
    // facing the lens from wherever he is, then the way he will walk
    const toLens = front3.copy(camera.position).sub(hung);
    const yaw = Math.atan2(toLens.x, toLens.z) * (1 - f.turn) + pose.yaw * f.turn + f.look * 0.22;
    const pitch = -Math.atan2(toLens.y, Math.hypot(toLens.x, toLens.z)) * (1 - f.turn) + f.nod * 0.28;
    gufi.hang(hung, meters / GUFI_SIZE, f.tall * (1 + (pose.tall.value - 1) * f.turn), yaw, pitch, f.lean, f.trail, f.logo);
    aura.around(hung, meters, f.tall, f.lean, camera);
    const wide = { ...face };
    for (const k of ["open", "width", "lidA", "lidO", "happy"] as const) wide[k] += (LOGO_FACE[k] - wide[k]) * (1 - f.turn);
    gufi.face(wide, f.lids);
    gufi.gaze.rotation.set(f.nod * 0.1, f.look * 0.2, 0);
  };

  return {
    prepare: () => (preparing ??= prepare()),
    home(to, left) { arriving = { from: to, seconds: 0, left }; },
    arrive(from: Spot, seconds: number) {
      const over = still || seconds >= ARRIVAL;
      if (over && arriving) touchdown = !still;
      arriving = over ? null : { from, seconds };
      // before the first frame there is no camera yet, and he is still on the logo anyway
      const to = respawns >= 0 ? onScreen(camera, g.x, g.y, GUFI_SIZE, size.width, size.height) : from;
      const { x, y, size: across } = over ? { ...to } : flight(from, to, seconds);
      return { x, y, size: across, landed: over };
    },
    // the opening lands the header's Gufi here: same framing as the first frame, on a camera of its own
    locate(view: GameView) {
      const settled = newRig();
      const eye = camera.clone();
      follow(settled, view.gufi, level, camera.aspect, small ? 0.86 : 1, 0, true);
      aim(eye, settled, view.time, still);
      return onScreen(eye, view.gufi.x, view.gufi.y, GUFI_SIZE, size.width, size.height);
    },
    draw(prev, next, alpha, dt) {
      if (!warm) warmUp();
      if (pace(speed, dt)) fit();
      const cut = next.respawns !== respawns;
      respawns = next.respawns;
      const from = cut ? next : prev;
      const mix = (a: number, b: number) => a + (b - a) * alpha;
      time = mix(from.time, next.time);
      Object.assign(g, next.gufi);
      g.x = mix(from.gufi.x, next.gufi.x);
      g.y = mix(from.gufi.y, next.gufi.y);
      g.vx = mix(from.gufi.vx, next.gufi.vx);
      g.vy = mix(from.gufi.vy, next.gufi.vy);

      const { ending } = next;
      if (cut) Object.assign(pose, newPose(g.facing));
      const landed = !cut && next.gufi.sinceLand < sinceLand && next.gufi.grounded;
      sinceLand = next.gufi.sinceLand;
      if (touchdown) {
        // the end of the opening's fall goes into his body
        pose.tall.velocity -= 5;
        puffs.dust(time, g.x, g.y, 0.6);
        gufi.gaze.rotation.y = 0;
        touchdown = false;
      }
      const gaze = gazeAt(ending > 0 || g.dead ? null : interestOf(level, next), next, pose.yaw, pose.stillFor > 0.25);
      pose.look = gaze.turn;
      movePose(pose, g, landed, dt, still);
      if (!g.dead) [fate, falling] = [null, Math.max(0, -g.vy)];
      else if (fate) fate.t += dt;
      else fate = { cause: causeOf(level, next), t: 0, speed: falling };
      const last = fate && dying(fate.cause, fate.t, fate.speed, g.facing, still);
      charge = last?.charge ?? 0;
      const breath = still ? 0 : Math.sin(time * 2.1) * 0.012;
      const scare = frightened(pose, g.facing, still);
      if (last) gufi.pose(g.x + last.x, g.y + last.y, 0, last.tall, pose.yaw * 0.7, last.lean, 0, fate?.cause === "fall" && !still ? 1.5 : 0);
      else gufi.pose(g.x + pose.back + scare.x, g.y, pose.lift, (pose.tall.value + breath) * scare.tall, pose.yaw, pose.lean.value + scare.lean, still ? 0 : pose.furX.value * 1.7, still ? 0 : pose.furY.value * 1.7);
      gufi.bristle(last?.bristle ?? 0, charge);
      jolt.visible = charge > 0;
      jolt.position.copy(gufi.center);
      jolt.material.uniforms.uGain.value = charge * 1.6;
      moveFace(face, g.mood, dt);
      gufi.face(face, last ? last.eyes : blink(time, 1));
      gufi.gaze.rotation.x = ease(gufi.gaze.rotation.x, g.grounded ? gaze.up : Math.max(-0.22, Math.min(0.22, -g.vy * 0.035)), 9, dt);
      gufi.gaze.rotation.y = ease(gufi.gaze.rotation.y, gaze.side, 9, dt);
      if (last?.up) gufi.gaze.rotation.x = -0.34 * last.up;
      if (charge > 0.3) puffs.sparks(time, gufi.center.x, gufi.center.y, 3, 3.4);
      if (pose.puff && !still && !last) puffs.dust(time, g.x - g.facing * 0.1, g.y, pose.puff);

      boxes.draw(from, next, alpha, cut, dt, still);
      tokens.draw(next, time, dt, gufi.center, still);
      if (tokens.taken && !still) puffs.sparks(time, tokens.taken.x, tokens.taken.y, 12, 1.7);
      sparks.draw(next, time, dt, puffs, still);
      const got = next.tokens.filter((t) => t.taken).length;
      const { joy } = next.bobby;
      crumbles.draw(from, next, alpha, cut, time, dt, puffs, still);
      doors.draw(from, next, alpha, cut, time, dt, puffs, still);
      rollers.draw(from, next, alpha, cut, time, puffs, still);
      fans.draw(next, dt);
      lifts.draw(from, next, alpha, cut);
      circuits.draw(next, cut, dt, still);
      sign.draw(next, cut, dt, still);
      veils.draw(next, cut, dt);
      // the last scene: the light runs back along the cable and the view goes with it
      const back = ending > 0 ? lightReturns(ending, 0, cable.length) : null;
      const wire = back ? cable.at(back.front) : null;
      arrivedAt = ending >= 1 ? Math.max(0, arrivedAt) + dt : -1;
      const end = homecoming(arrivedAt);
      pageSwitch.draw(end.lit);
      // with reduced motion the view never left them
      air.uWhite.value = still ? 0 : end.white;
      const away = back !== null && !still && !end.home;
      const watched = away && back && wire ? THREE.MathUtils.lerp(g.x, wire.x, back.travel) : g.x;
      cable.lit(back ? back.front : null);
      if (back && back.flash > 0.85 && !still) puffs.sparks(time, level.bobby.x - 1.25, level.bobby.y + 0.4, 3, 2.4);
      cable.draw(time, dt, watched, puffs, still);
      cursors.draw(next, watched, time, dt, cut, still);
      drafts.draw(next, time, dt, cut, still);
      meal.show(next.bobby.mood === "sad" ? 0 : got);
      placeBobby(next.bobby.mood, joy, dt);
      glimpseBobby(g.x, g.y, dt);
      // a full bowl deserves a shower of crumbs
      if (next.bobby.mood === "happy" && joy >= 0.99 && !still && time > party) {
        party = time + 0.45;
        puffs.sparks(time, level.bobby.x + Math.sin(time * 7) * 0.7, level.bobby.y + 1.7, 7, 2.1);
      }

      follow(rig, g, level, camera.aspect, small ? 0.86 : 1, dt, cut);
      // `view`: where the picture is taken from; the game's own camera waits with him
      const view = { ...rig };
      if (away && back && wire) {
        // pulled back while it runs, so what goes by can be read; then up the cable to the page
        ride = back.travel < 0.02 ? rig.y : ease(ride, wire.y - 2.6, 3, dt);
        const { lerp } = THREE.MathUtils;
        view.x = lerp(rig.x, lerp(wire.x + 2, pageSwitch.at.x, back.rise), back.travel);
        view.y = lerp(rig.y, lerp(ride, pageSwitch.at.y - rig.offset - 0.2, back.rise), back.travel);
        view.height = lerp(rig.height * (1 + back.travel * 0.9), 6.6, back.rise);
      }
      aim(camera, view, time, still);
      if (q.light) {
        const reach = (view.height * camera.aspect) / 2;
        // all his fur, for nothing, through the whole way to him (and from afar he is seen from further to the side)
        bobby.group.visible = Math.abs(bobby.group.position.x - view.x) < reach * (bobby.group.position.z < 0 ? 1.6 : 1.3) + 2;
        hanging.only(view.x - reach - 2, view.x + reach + 2);
        sparks.only(view.x - reach - 3, view.x + reach + 3);
      }
      front.visible = !arriving;
      // the cables were hung for a wide screen: on a tall one they go up with its top edge
      front.position.y = Math.max(0, view.height - 18) / 2 + (camera.aspect < 1 ? 3 : 0);
      front.updateMatrixWorld();
      if (arriving) hang(arriving.from, arriving.seconds, arriving.left);
      aura.draw(arriving !== null, dt);
      front3.copy(gufi.center).project(camera);
      curtain.draw(last ? last.shut : null, front3, camera.aspect, dt);
      air.uDawn.value.set((front3.x + 1) / 2, (front3.y + 1) / 2, camera.aspect, watched);
      if (back && wire) {
        // where the cable doubles back the dark changes sides, and thins out while it does
        const ahead = cable.at(back.front - 5).x - wire.x;
        turning = back.travel === 0 ? 1 : ease(turning, ahead > 0 ? -1 : 1, 5, dt);
        dark.x = wire.x;
        dark.way = turning < 0 ? -1 : 1;
        dark.power = back.travel * (1 - back.rise) * Math.abs(turning);
      } else dark.follow(next.dark, next.dark ? (from.dark && !cut ? mix(from.dark.x, next.dark.x) : next.dark.x) : 0, dt, cut);
      const across = 2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect;
      front3.set(dark.x, view.y + view.offset, 0).project(camera);
      air.uDark.value.set((front3.x + 1) / 2, across, dark.power, view.x - across / 2);
      air.uDarkWay.value = dark.way;
      scenery.outlines.visible = dark.power > 0.01;
      air.uCookie.value = cookie.follow(view.x);
      moodAt(level.sections, view.x, mood, view.y);
      air.uLow.value.copy(mood.low);
      air.uHigh.value.copy(mood.high);
      air.uKey.value.copy(mood.key);
      air.uDir.value.copy(mood.dir);
      air.uShaft.value = mood.shaft;
      if (back) {
        const full = 1 + 0.7 * back.travel;
        air.uKey.value.multiplyScalar(full);
        air.uHigh.value.multiplyScalar(1 + (full - 1) * 0.6).lerp(RETURNED, 0.12 * back.travel);
      }
      air.uDensity.value = mood.density;
      air.uLight.value = mix(from.light, next.light);
      air.uTime.value = time;
      air.uFloor.value = view.y;
      air.uBall.value.set(gufi.center.x, gufi.center.y, 0, 0.5);
      returning = back && back.rise < 1 ? wire : null;
      lightLamps(next.bobby.mood, joy);

      shadow.draw(renderer, scene, view.x, view.y + 1, mood.dir, air.uShadowMat.value);
      renderer.render(scene, camera);
    },
    resize(width, height, dpr) {
      Object.assign(size, { width, height, dpr });
      camera.aspect = width / height;
      small = height < 500;
      camera.updateProjectionMatrix();
      fit();
      rig.ready = false;
    },
    dispose() {
      over = true;
      for (const thing of [crumbles, doors, rollers, fans, lifts, circuits, sign, veils, cable, pageSwitch, aura, curtain, cursors, drafts, scenery, boxes, tokens, meal, puffs, sparks, gufi, bobby, shadow, cookie, noise, world, chalk]) thing.dispose();
      for (const mesh of [wall, dust, front, jolt, ...(eyes ? [eyes] : [])]) {
        mesh.geometry.dispose();
        (mesh.material as THREE.Material).dispose();
      }
      renderer.dispose();
      // browsers keep only a few contexts alive: give this one back once the canvas has really left the
      // page. Checked a moment later, as React runs this before removing it, and StrictMode reuses it
      setTimeout(() => {
        if (!canvas.isConnected) renderer.forceContextLoss();
      }, 0);
    },
  };
};
