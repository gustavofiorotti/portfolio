"use client";
/* eslint-disable react-hooks/immutability -- three.js frame loop: refs and shared request objects are mutated per frame by design, outside React rendering */
import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { useMemo, useRef, type MutableRefObject } from "react";
import * as THREE from "three";
import { ambient, play } from "@/lib/sound";
import type { PressRequest } from "./press";
import { Eye, MOODS, type EyeShape } from "./Eye";
import { PRESS_UP, SW } from "./switch-spot";
import { Strands } from "./Strands";
import { step, type Throw } from "./throw";
import { createHeard, pokeSounds, throwSounds } from "./bobby-sounds";
import { createThrowTalk, throwTalk, type ThrowSay, type ThrowTalk } from "./throw-talk";
import { reachable, useGrab } from "./useGrab";
import { FooterGufi } from "./FooterGufi";
import { FrameDriver } from "./FrameDriver";
import { Overlays } from "./overlays";
import { DepthShade } from "./DepthShade";
import { useShadowTexture } from "./shadow-texture";
import { SmashedSwitch } from "./SmashedSwitch";
import { Switch3D } from "./Switch3D";
import { PPU, ViewRig, type Anchor, type Layout } from "./ViewRig";
import { PhoneRig, phonePointer } from "./PhoneRig";
import { LightBulb } from "./LightBulb";
import { MeterProbe } from "./MeterProbe";
import { walkOffsetPx } from "./walk";
import { bringHome } from "./lost";
import { bulbHand, handPose, punch } from "./hands";
import { BREAK_S, bulbSmash, drawnBack, FIST_S, RIP, ripSeconds } from "@/game/ui/rip";
import type { Mood } from "./moods";
import { COAT } from "./phone";
import { angerAt, calm, calmedDown, createFeel, endStroke, levelOf, nextEggCount, pettable, poke as addPoke, pokeSay, rageAt, stroke } from "./feelings";
import { heartsDue } from "./heart-burst";
import { BREATH_SWELL, breathOf, firstLineDue, idleLineFits, SLEEPY_AFTER, sleepLine, sleepPose, zzzNow, type SleepStage, type Zzz } from "./sleep";

export type { PressRequest } from "./press";
export type Pointer = { x: number; y: number; lastMove: number; speed: number };

const BODY = "#D97757"; // Claude Code orange, chosen by Gustavo
const GAIN = 1.75; // the fur lighting reads darker than the chosen orange; this brings it back
const EYES = "#1C1C20";
const damp = THREE.MathUtils.damp;
const ease = (x: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);
/** What Bobby says in a bubble; the stage picks the words (messages bobby.*). */
export type Say =
  | "hello" | "poke" | "angry" | "eggDone" | "pet" | "soothed" | ThrowSay | "switchOn" | "switchOff" | "idle"
  | "yawn" | "doze" | "jolt" | "asleep" | "wake"
  | "invite" // to turn the sounds on: at most once per visit
  | "calm" // not a line either: poked, he is over it (feelings.ts), so the invitation can come
  | "hush"; // not a line: the happy face came, so an angry bubble goes away with the angry face
const HAND_Z = 0.13; // the pressing hand, in front of the switch plane (units)
const PRESS_S = 0.6; // the whole reach-press-return; the theme flips halfway

type State = {
  squash: number; vel: number; hurtT: number; pet: number; surpriseT: number;
  glanceT: number; glance: [number, number]; mood: Mood; shake: number; rage: number;
  pressT0: number; pressed: boolean; happyT: number; pokeAt: boolean; poked: boolean; behind: boolean; shade: number;
  holdUntil: number; framed: boolean; walking: number; talk: ThrowTalk; nextIdle: number; petSaid: number;
  /** poked since the last time a stroke made him happy: that first happy stroke speaks at once */
  needsSoothe: boolean; petFace: boolean; heartsAt: number; pressDark: boolean;
  sleep: SleepStage | null; idleSaid: number; breath: number;
};

type SceneProps = {
  onContextLost?: () => void; dark: boolean; onToggle: () => void; press: MutableRefObject<PressRequest>;
  pointer: MutableRefObject<Pointer>; still: boolean; th: MutableRefObject<Throw>; anchor: MutableRefObject<Anchor>;
  layout: MutableRefObject<Layout>; onBehind: (behind: boolean) => void; onFirstFrame?: () => void;
  onSay?: (what: Say) => void;
  /** The n-th click on him in a row. */
  onClicks?: (n: number) => void;
  /** a burst of hearts over his head (petting, rate-limited here) */
  onHearts?: () => void;
  /** greeting wave: the left hand waves until this time (performance.now ms) */
  greet: MutableRefObject<number>;
  /** phones and tablets: small, in a box of his own, with the light bulb in his hand (phone.ts) */
  phone?: boolean;
  /** phones: one pixel per point, after a slow spell */
  light?: boolean;
  /** the phone cannot keep up with him */
  onChoke?: () => void;
};

const wallS = () => performance.now() / 1000;

function Plush({ dark, onToggle, press, pointer, still, th, layout, onBehind, onFirstFrame, onSay, onClicks, onHearts, greet, phone }: SceneProps) {
  const feel = useRef(createFeel());
  const zzz = useRef<Zzz>({ count: 0, nextAt: 0 });
  const carrier = useRef<THREE.Group>(null);
  const scene = useRef<THREE.Group>(null);
  const drool = useRef<THREE.Mesh>(null);
  const clicks = useRef(0); // clicks in a row, towards the secret
  const clickAt = useRef(-Infinity); // last click (wall clock s): a pause resets the count
  const clock = useThree((s) => s.clock);
  const { grab, hover, dragged } = useGrab({ th, layout, clock, still });
  const lost = useRef({ out: 0 });
  const heard = useRef(createHeard());
  const float = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  const eyesPivot = useRef<THREE.Group>(null);
  const hands = useRef<(THREE.Group | null)[]>([]);
  const shadow = useRef<THREE.Mesh>(null);
  const shadowTex = useShadowTexture();
  const tmp = useMemo(() => new THREE.Vector3(), []);
  const expr = useRef<EyeShape>({ ...MOODS.normal });
  const st = useRef<State>({
    squash: 1, vel: 0, hurtT: 0, pet: 0, surpriseT: 0, glanceT: 0,
    glance: [0, 0], mood: "normal", shake: 0, rage: 0, pressT0: -10, pressed: false, happyT: 0, pokeAt: false, poked: false, behind: false, shade: 1, holdUntil: 0, framed: false, walking: 0, talk: createThrowTalk(), nextIdle: 18, petSaid: -100, needsSoothe: false, petFace: false, heartsAt: -100, pressDark: false, sleep: null, idleSaid: 0, breath: -1,
  });

  useFrame((state, delta) => {
    const s = st.current;
    const p = pointer.current;
    const t = state.clock.elapsedTime;
    if (!float.current || !body.current || !eyesPivot.current || !shadow.current || !carrier.current || !scene.current || !drool.current) return;

    // drag and throw: physics in throw.ts; hits squash him, and he runs home behind the cards
    const f = th.current;
    step(f, delta, t, layout.current.bounds);
    throwSounds(heard.current, f, t);
    if (bringHome(lost.current, f, layout.current, delta)) Object.assign(s, { squash: 1, vel: 0, shake: 0 });
    if (f.impact > 0) {
      s.vel -= Math.min(4, f.impact * 0.12);
      s.shake = Math.min(1, f.impact / 20);
      if (f.impact > 12) s.hurtT = t + 0.9;
      f.impact = 0;
    }
    const away = f.mode !== "home" && f.mode !== "pending";
    if (!s.framed) {
      s.framed = true;
      onFirstFrame?.();
    }

    // walk along the right edge with the scroll (walk.ts); stay at the switch while pressing it
    const L = layout.current;
    const rip = ripSeconds(); // furious, he is breaking the light: the game's opening (rip.ts)
    const breaking = rip >= 0 && rip < BREAK_S;
    const punching = breaking && rip < FIST_S;
    const wantsSwitch = breaking || (press.current.pending > 0 && !away) || t < s.holdUntil;
    // while he is out (held, flying, dizzy, running home) the walk freezes, so scrolling the page
    // does not drag him along; once home he walks on to where the scroll wants him
    const walkTo = phone ? 0 : away ? L.walk : still || wantsSwitch ? 0 : -walkOffsetPx(L.progress, state.size.height) / PPU;
    const before = L.walk;
    L.walk = still ? walkTo : damp(L.walk, walkTo, wantsSwitch && !away ? 9 : 4.5, delta);
    L.moving = Math.abs(walkTo - L.walk) > 0.004;
    s.walking = damp(s.walking, Math.min(1, Math.abs(L.walk - before) / Math.max(delta, 1e-3) / 2), 10, delta);
    carrier.current.position.set(f.x, f.y + L.walk, 0);
    L.headX = (L.rootX - 0.45 + f.x + float.current.position.x) * PPU;
    L.headY = -(L.rootY + 0.05 + f.y + L.walk + float.current.position.y + 1.3) * PPU;
    const behind = f.mode === "running";
    if (behind !== s.behind) {
      s.behind = behind;
      onBehind(behind);
    }

    // pokes resolve here so every timer shares the frame clock
    if (s.pokeAt) {
      s.pokeAt = false;
      s.hurtT = t + 0.8;
    }
    const lvl = levelOf(angerAt(feel.current, t));
    // bubbles for what just happened (the stage rate-limits and picks the words)
    const thrownSay = throwTalk(s.talk, f.mode, t); // "ei, me solta!" while held (throw-talk.ts)
    if (thrownSay) onSay?.(thrownSay);
    if (s.poked && !away && !breaking && calmedDown(feel.current, t, wallS() - clickAt.current)) {
      s.poked = false;
      onSay?.("calm");
    }
    // he chats now and then by himself; the third line teases the secret (🥚?), never the first
    const quietFor = (performance.now() - p.lastMove) / 1000;
    if (t > s.nextIdle || firstLineDue(s.idleSaid, quietFor)) {
      s.nextIdle = t + 20 + Math.random() * 15;
      if (!away && lvl === 0 && !s.sleep && s.idleSaid < 6 && idleLineFits(quietFor)) {
        s.idleSaid += 1; // a few lines per visit, not forever
        onSay?.("idle");
      }
    }
    // light switch: 1 s timeline (look, reach, press, come back); the theme flips at the press
    // a request that comes during a press waits for it to end (it used to be dropped, and the
    // light never changed)
    if (press.current.pending > 0 && (away || (Math.abs(L.walk) < 0.04 && t - s.pressT0 > PRESS_S))) {
      press.current.pending -= 1;
      press.current.at = performance.now();
      s.holdUntil = t + PRESS_S + 0.6; // stays by the switch for the press and a moment after
      if (away) {
        // away from the switch: the theme flips at once, no reach
        onToggle();
        s.happyT = t + 2.4;
      } else {
        s.pressT0 = t;
        s.pressed = false;
        s.pressDark = dark;
      }
    }
    const pp = (t - s.pressT0) / PRESS_S;
    const pressing = pp >= 0 && pp < 1;
    if (pressing && pp >= (phone ? 0.3 : 0.5) && !s.pressed) {
      s.pressed = true;
      s.happyT = t + 2.4; // pleased with himself after every press
      onSay?.(dark ? "switchOn" : "switchOff");
      onToggle();
      s.vel -= 0.9;
    }

    const idleFor = (performance.now() - p.lastMove) / 1000;
    if (s.sleep && idleFor < 0.2 && p.speed > 0.02) {
      s.surpriseT = t + 1.1; // woken up
      if (s.sleep === "asleep" || s.sleep === "drop") {
        onSay?.("wake");
        play("wake");
      }
    }
    const petting = s.pet > 0.35;
    // the petting face just came: an angry bubble must not outlive the angry face
    if (petting && !s.petFace) onSay?.("hush");
    s.petFace = petting;
    const waving = performance.now() < greet.current; // hello when he first shows up
    let mood: Mood = "normal";
    if (breaking) mood = "furioso";
    else if (pressing) mood = "normal";
    else if (f.mode === "held" || f.mode === "flying") mood = "susto";
    else if (f.mode === "dizzy") mood = "dor";
    else if (petting || waving) mood = "feliz"; // a stroke shows at once, even mid-tantrum (it also calms him)
    else if (lvl === 4) mood = "furioso";
    else if (lvl === 3) mood = "bravo";
    else if (lvl === 2) mood = "irritado";
    else if (t < s.hurtT) mood = "dor";
    else if (t < s.surpriseT) mood = "susto";
    else if (t < s.happyT) mood = "feliz";
    else if (idleFor > SLEEPY_AFTER && s.walking < 0.05 && !L.moving) mood = "sono"; // walking with the scroll wakes him up
    // falling asleep: yawn, nod off and jolt awake twice, then out for good (sleep.ts)
    const pose = mood === "sono" && !still ? sleepPose(idleFor - SLEEPY_AFTER) : null;
    const stage = pose?.stage ?? null;
    const said = sleepLine(s.sleep, stage);
    if (said && said !== "asleep") onSay?.(said);
    if (said === "yawn") play("yawn");
    const breath = stage === "asleep" ? breathOf(idleFor) : idleFor < SLEEPY_AFTER ? -1 : s.breath;
    if (breath > s.breath) ambient("snore");
    s.breath = breath;
    if (zzzNow(zzz.current, stage, said, idleFor < SLEEPY_AFTER, t)) onSay?.("asleep"); // at most 3 per nap (sleep.ts)
    s.sleep = stage;
    if (mood !== s.mood) {
      s.mood = mood;
      if (mood === "susto") s.vel += 2.2;
    }
    s.pet = Math.max(0, s.pet - delta * 0.5);

    // eyes ease towards the mood's shape; blink on top
    const target = MOODS[mood];
    const e = expr.current;
    const k = mood === "dor" || mood === "susto" ? 20 : 10;
    (Object.keys(target) as (keyof EyeShape)[]).forEach((key) => (e[key] = damp(e[key], target[key], k, delta)));
    if ((mood === "normal" || mood === "irritado" || mood === "bravo") && t % 3.8 > 3.68) e.open = Math.min(e.open, 0.08);
    if (pose) {
      e.open = damp(e.open, pose.open, pose.stage === "jolt" ? 30 : 9, delta);
      if (pose.stage === "jolt") e.lidO = damp(e.lidO, 0.3, 30, delta); // eyes pop wide open
    }

    // body language (no idle motion when the visitor asked for less motion)
    const motion = still ? 0 : 1;
    const bob = Math.sin(t * 1.6 * (mood === "sono" ? 0.55 : 1)) * (mood === "sono" ? 0.03 : 0.06) * motion;
    const hop = f.mode === "running" ? Math.abs(Math.sin(t * 16)) * 0.1 : s.walking > 0.15 ? Math.abs(Math.sin(t * 13)) * 0.07 * s.walking * motion : mood === "feliz" ? Math.abs(Math.sin(t * 7)) * 0.07 * motion : 0;
    float.current.position.y = 0.05 + bob + hop;
    // squash spring, stepped at most 1/15 s (as throw.ts): a long pause (hidden tab) must not blow it up
    const sdt = Math.min(delta, 1 / 15);
    s.vel += (1 - s.squash) * 170 * sdt;
    s.vel *= Math.exp(-8 * sdt);
    s.squash += s.vel * sdt;
    const swell = pose?.stage === "asleep" ? BREATH_SWELL : 0.012; // deeper breaths while asleep (sleep.ts)
    const sy = s.squash * (1 + Math.sin(t * 1.6 + 1.2) * swell * motion) * (1 + (pose?.yawn ?? 0) * 0.09);
    // click after click he puffs up and trembles harder, until he blows up (feelings.ts)
    s.rage = damp(s.rage, rageAt(clicks.current, wallS() - clickAt.current), 6, delta);
    const puff = 1 + s.rage * 0.09;
    body.current.scale.set(1 + (1 - sy) * 0.65, sy, 1 + (1 - sy) * 0.65).multiplyScalar(puff);
    s.shake = Math.max(0, s.shake - delta * 2.5);
    const tremble = (mood === "furioso" ? Math.sin(t * 62) * 0.03 : mood === "bravo" ? Math.sin(t * 48) * 0.012 : 0) * (1 + s.rage * 1.2) * motion;
    body.current.position.x = Math.sin(t * 55) * 0.04 * s.shake * motion + tremble;
    const rz = mood === "feliz" ? Math.sin(t * 7) * 0.12 * motion : mood === "sono" ? 0.16 : 0;
    const rx = mood === "furioso" ? 0.22 : mood === "bravo" ? 0.14 : mood === "irritado" ? 0.06 : pose ? pose.nod : mood === "sono" ? 0.12 : 0;
    const lean = (punching || (pressing && pp < 0.8)) && !phone;
    // his whole body goes back with the fist and into the blow
    const swing = punching ? (phone ? 0.1 : 0.34) * (drawnBack(rip) - 0.4) : 0;
    const tilt = away ? THREE.MathUtils.clamp(-f.vx * 0.015, -0.5, 0.5) : rz;
    body.current.rotation.z = damp(body.current.rotation.z, (lean ? -0.13 : tilt) + swing, punching ? 22 : 8, delta);
    float.current.position.x = damp(float.current.position.x, lean ? 0.22 : 0, 6, delta);
    body.current.rotation.x = damp(body.current.rotation.x, rx, pose?.stage === "jolt" ? 20 : 6, delta);
    // a drop of drool at the corner of the face while he sleeps
    const dr = pose?.drool ?? 0;
    drool.current.visible = dr > 0.02;
    drool.current.scale.set(0.05 + 0.03 * dr, 0.06 + 0.1 * dr, 0.05);
    shadow.current.scale.setScalar(1.3 - (bob + hop) * 1.4);
    s.shade = damp(s.shade, away ? 0 : 1, 10, delta);
    (shadow.current.material as THREE.MeshBasicMaterial).opacity = (0.9 - (bob + hop) * 2) * s.shade;

    // hands; the right one reaches for the raised half of the rocker during a press
    const sceneRoot = scene.current;
    hands.current.forEach((h, i) => {
      if (!h || !h.parent) return;
      const sd = i === 0 ? -1 : 1;
      let { x, y, z } = handPose(mood, sd, t, motion, pose?.yawn ?? 0);
      let kk = 10;
      if (waving && sd < 0 && !pressing) {
        // hand up beside the head, waving side to side
        y = 0.46; x = sd * (1.06 + Math.sin(t * 13) * 0.12 * motion); z = 0.3;
        kk = 16;
      }
      if (phone && sd > 0 && breaking) {
        [x, y, z] = bulbSmash(rip);
        kk = 40;
      } else if (phone && sd > 0) [x, y, z] = bulbHand(pressing ? pp : 1, mood === "furioso" ? Math.sin(t * 30) * motion : 0);
      else if (sd > 0 && (punching || (pressing && pp < 0.66))) {
        // the raised half when the press began: top in light, bottom in dark. Not `dark`, which
        // flips some frames after the press (the theme swap runs in a view transition), and
        // used to send the hand to the other half right as it pressed
        const up = punching ? 0 : s.pressDark ? -PRESS_UP : PRESS_UP;
        tmp.set(SW.x, SW.y + up, SW.z); // the switch is flat on the screen plane (z = 0)
        // SW lives in this scene's space, which the view rig moves around the screen: take it to
        // world space before going into the hand's (treating it as world sent the hand far left)
        sceneRoot.updateWorldMatrix(true, false);
        sceneRoot.localToWorld(tmp);
        // the hand floats HAND_Z in front of the switch: pull it towards the camera's axis so that,
        // seen through the lens, it covers the press point instead of landing to its right
        const cam = state.camera.position, hz = tmp.z + HAND_Z;
        const k = (cam.z - hz) / (cam.z - tmp.z);
        tmp.set(cam.x + (tmp.x - cam.x) * k, cam.y + (tmp.y - cam.y) * k, hz);
        h.parent.updateWorldMatrix(true, false);
        h.parent.worldToLocal(tmp);
        if (punching) {
          ({ x, y, z } = punch(tmp, drawnBack(rip)));
          kk = 45;
        } else if (pp < 0.28) { x = 0.95; y = -0.28; z = 0.05; }
        else if (pp < 0.5) {
          const f = ease((pp - 0.28) / 0.22);
          x = THREE.MathUtils.lerp(0.95, tmp.x, f); y = THREE.MathUtils.lerp(-0.28, tmp.y, f); z = THREE.MathUtils.lerp(0.05, tmp.z, f);
        } else { x = tmp.x; y = tmp.y; z = tmp.z - 0.07; }
        kk = 28;
      }
      h.position.set(damp(h.position.x, x, kk, delta), damp(h.position.y, y, kk, delta), damp(h.position.z, z, kk, delta));
      const squish = sd > 0 && pressing && pp >= 0.5 && pp < 0.62 ? 0.8 : 1;
      h.scale.set(damp(h.scale.x, 2 - squish, 20, delta), damp(h.scale.y, 2 - squish, 20, delta), damp(h.scale.z, squish, 20, delta));
    });

    // eyes follow the pointer (less when sleepy or hurt) and look at the switch while pressing
    if (t > s.glanceT) {
      s.glance = [(Math.random() * 2 - 1) * 0.25, (Math.random() * 2 - 1) * 0.12];
      s.glanceT = t + 1.5 + Math.random() * 2.5;
    }
    const follow = mood === "sono" || mood === "dor" ? 0.15 : 1;
    const tx = (p.x * 0.42 + s.glance[0] * 0.3 * motion) * follow;
    const ty = (p.y * 0.28 + s.glance[1] * 0.3 * motion) * follow;
    const look = (pressing && pp < 0.75) || (breaking && rip < RIP + 0.8);
    eyesPivot.current.rotation.y = damp(eyesPivot.current.rotation.y, look ? (phone ? 0.2 : 0.34) : tx, look ? 14 : 8, delta);
    eyesPivot.current.rotation.x = damp(eyesPivot.current.rotation.x, look ? (phone ? -0.3 : 0.02) : -ty, 8, delta);
  });

  const poke = (ev: ThreeEvent<MouseEvent>) => {
    ev.stopPropagation();
    if (dragged.current || !reachable(th.current, ev.nativeEvent.clientX, ev.nativeEvent.clientY)) return; // a drag, or a control on top
    const s = st.current;
    // hit while being petted: the happy face goes at once and he turns angry (feelings.ts)
    const petting = s.pet > 0.35;
    if (petting) s.pet = 0;
    const lvl = addPoke(feel.current, clock.elapsedTime, petting, wallS());
    s.vel -= 3 + lvl * 0.6;
    s.shake = Math.min(1.6, 0.8 + lvl * 0.2);
    s.pokeAt = true;
    s.poked = true;
    s.needsSoothe = true;
    // wall clock, not the scene clock: that one runs at ~1 fps while he is still
    clicks.current = nextEggCount(clicks.current, clickAt.current, wallS());
    clickAt.current = wallS();
    pokeSounds(lvl, clicks.current);
    onSay?.(pokeSay(clicks.current, petting));
    onClicks?.(clicks.current); // after his words: the last one has a line of its own
  };
  const petMove = (ev: ThreeEvent<PointerEvent>) => {
    const s = st.current;
    if (th.current.mode !== "home") return;
    if (stroke(feel.current, ev.nativeEvent.clientX, ev.nativeEvent.clientY) && pettable(feel.current, wallS())) {
      s.pet = Math.min(1.4, s.pet + 0.3);
      calm(feel.current, clock.elapsedTime);
      if (s.pet > 0.35) play("coo"); // he hums while the strokes go on
      // he likes it: hearts float up with the happy face, now and then (heart-burst.ts)
      if (s.pet > 0.35 && heartsDue(s.heartsAt, clock.elapsedTime)) {
        s.heartsAt = clock.elapsedTime;
        onHearts?.();
      }
      if (s.needsSoothe && s.pet > 0.35) {
        // the first stroke that cheers him up after the pokes answers at once (one urgent line)
        s.needsSoothe = false;
        s.petSaid = clock.elapsedTime;
        onSay?.("soothed");
      } else if (s.pet > 0.5 && clock.elapsedTime - s.petSaid > 8) {
        s.petSaid = clock.elapsedTime;
        onSay?.("pet");
      }
    }
  };
  const petEnd = () => endStroke(feel.current);

  return (
    <group ref={scene}>
      <ambientLight intensity={1.7} />
      <directionalLight position={[-2, 3, 4]} intensity={1.4} />
      <group position={[-0.45, 0, 0]}>
        <group ref={carrier}>
          <mesh ref={shadow} rotation-x={-Math.PI / 2} position={[0, -1.08, 0]}>
            <planeGeometry args={[1.25, 1.25]} />
            <meshBasicMaterial map={shadowTex} transparent depthWrite={false} />
          </mesh>
          <group ref={float}>
            <group ref={body}>
              {/* fewer, thicker, longer strands: at Bobby's size fine fur blurred into a smooth surface (Gustavo, 19/11) */}
              <Strands radius={0.92} {...(phone ? COAT.body : { count: 9000, width: 0.033 })} length={0.25} color={BODY} gain={GAIN} faceTrim={0.3} still={still} onClick={poke} onPointerMove={petMove} onPointerDown={grab} onPointerOver={hover(true)} onPointerOut={(e) => (hover(false)(e), petEnd())} />
              <mesh ref={drool} position={[0.36, -0.3, 0.9]} visible={false}>
                <sphereGeometry args={[1, 16, 12]} />
                <meshStandardMaterial color="#cfe3f2" roughness={0.1} metalness={0.1} transparent opacity={0.85} />
              </mesh>
              <group ref={eyesPivot}>
                <group position={[0, 0.08, 1.0]}>
                  {[-1, 1].map((sd) => (
                    <group key={sd} position={[sd * 0.215, 0, -0.025]} rotation={[0, sd * 0.13, 0]}>
                      <Eye side={sd} color={EYES} expr={expr} />
                    </group>
                  ))}
                </group>
              </group>
              {[-1, 1].map((sd, i) => (
                <group key={sd} ref={(g) => { hands.current[i] = g; }} position={[sd * 1.02, -0.36, 0.22]}>
                  <Strands radius={0.17} {...(phone ? COAT.hand : { count: 1800, width: 0.013 })} length={0.09} color={BODY} gain={GAIN} seed={sd > 0 ? 11 : 13} still={still} />
                  {phone && sd > 0 && <LightBulb lit={!dark} still={still} />}
                </group>
              ))}
            </group>
          </group>
        </group>
      </group>
    </group>
  );
}

/**
 * The canvas: low-power GPU, capped resolution, renders on demand. It covers the viewport so Bobby
 * can be thrown anywhere; pointer events come from the page, so the canvas never blocks the
 * content under it. A hidden tab already stops it (the browser pauses requestAnimationFrame).
 * The frameloop never changes: R3F resets its clock to 0 on every change, which left the scene's
 * deadlines (holdUntil, pressT0…) far in the future after the tab came back, so Bobby stood at
 * the switch instead of following the scroll and ignored presses.
 */
export default function MascotScene(scene: SceneProps) {
  const root = useRef<THREE.Group>(null);
  const { phone } = scene;
  const plush = (
    <group ref={root}>
      <Plush {...scene} />
    </group>
  );
  return (
    <Canvas
      frameloop="demand"
      dpr={phone ? (scene.light ? 1 : [1, 2]) : [1, 1.25]}
      gl={{ antialias: true, alpha: true, powerPreference: "low-power" }}
      camera={{ manual: true, position: [0, 0.35, 4.6], fov: 36, near: 0.1, far: 60 }}
      eventSource={document.body}
      eventPrefix="client"
      // phones: a box that never changes size. R3F measures it again on every resize, and Safari's bar
      // fires dozens per scroll: by its layout size, or a gesture's scale (phone.css) resized the canvas
      resize={phone ? { scroll: false, offsetSize: true } : undefined}
      flat
      onCreated={(state) => {
        if (phone) state.setEvents({ compute: phonePointer(scene.layout, scene.th) });
        const canvas = state.gl.domElement;
        canvas.addEventListener("webglcontextlost", (e) => {
          e.preventDefault();
          // R3F drops the context of a canvas it has already unmounted (crossing 1024 px swaps the
          // scene): that is not a failure of the one on the screen
          if (canvas.isConnected) scene.onContextLost?.();
        });
      }}
    >
      <FrameDriver pointer={scene.pointer} press={scene.press} still={scene.still} th={scene.th} layout={scene.layout} greet={scene.greet} onChoke={phone ? scene.onChoke : undefined} />
      {phone ? (
        <>
          {plush}
          {/* after him: it moves his box to where this very frame left him */}
          <PhoneRig anchor={scene.anchor} root={root} th={scene.th} layout={scene.layout} />
          {MeterProbe && <MeterProbe th={scene.th} layout={scene.layout} />}
        </>
      ) : (
        <>
          <ViewRig anchor={scene.anchor} root={root} th={scene.th} layout={scene.layout} />
          <Overlays>
            <DepthShade th={scene.th} layout={scene.layout} />
            {plush}
            <Switch3D dark={scene.dark} still={scene.still} />
            {!scene.still && <SmashedSwitch dark={scene.dark} />}
            <FooterGufi still={scene.still} />
          </Overlays>
        </>
      )}
    </Canvas>
  );
}
