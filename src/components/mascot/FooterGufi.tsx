"use client";
/* eslint-disable react-hooks/immutability -- three.js frame loop: camera, groups and shared refs are mutated per frame by design */
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { hoppingHome } from "@/game/ui/home";
import { Eye, MOODS, type EyeShape } from "./Eye";
import { GufiCoat } from "./GufiCoat";
import { useOverlay } from "./overlays";
import { EYE_TILT, EYE_TILT_FRONT, GAZE_YAW, gazeAt, newGaze, type Look } from "./gufi-gaze";
import { changingFace, faceAt, hopAt, watchHappy } from "./gufi-happy";
import { FUR_STRANDS, FUR_WIDTH, MIN_STRANDS, SETTLE_FRAMES, blinkOpen, frameUpperHalf, newPace, paceFrame, riseAt, turnAt, whenShown } from "./gufi-frame";

// the logo's Gufi (header): the red face with the darker rim, same seed as the logo render
const RED = "#C41E1A";
const RIM = "#7A0E0A";
const EYES = "#FAFAF9";
const DIST = 9;
// the strand count this visit settled on, so the next page view starts there instead of measuring again
const COUNT_KEY = "gufi-strands";

function storedCount(base: number): number {
  try {
    const n = Number(sessionStorage.getItem(COUNT_KEY));
    return n > 0 ? Math.min(base, Math.max(MIN_STRANDS, n)) : base;
  } catch {
    return base;
  }
}

/**
 * The footer's Gufi, live: the header logo's character drawn in Bobby's canvas over the footer
 * stage (.gufi-stage), peeking from the page's bottom edge cut a little under his eyes,
 * breathing, blinking, slowly reading what is above him with his eyes and now and then looking at
 * you, and turning to face you as the page reaches its end. When the e-mail is copied he is happy
 * for a moment: ^^ eyes and two hops (gufi-happy.ts). Once he is really
 * on screen (drawn, in a canvas that finished fading in), <html data-gufi3d> hides the still
 * picture that stands in for him on phones and without 3D; until then the picture stays, so there
 * is never an empty gap between the two.
 */
export function FooterGufi({ still }: { still: boolean }) {
  const gl = useThree((s) => s.gl);
  const invalidate = useThree((s) => s.invalidate);
  const scene = useMemo(() => new THREE.Scene(), []);
  const camera = useMemo(() => new THREE.PerspectiveCamera(20, 1, 0.1, 40), []);
  const body = useRef<THREE.Group>(null);
  const eyes = useRef<THREE.Group>(null);
  const tilt = useRef<THREE.Group>(null);
  const gaze = useRef(newGaze());
  const look = useRef<Look>({ side: 0, front: 0 });
  const expr = useRef<EyeShape>({ ...MOODS.normal });
  const stage = useRef<Element | null>(null);
  const visible = useRef(false);
  const turn = useRef(0);
  const blinkAt = useRef(3);
  // his mood and when it changed (performance.now, as the scene clock hardly runs while he is still)
  const mood = useRef({ happy: false, since: -Infinity });
  const held = useRef(0); // time his gaze stood still while he was happy (s)
  const pace = useRef(newPace());
  const handedOver = useRef(false);
  const stopHandover = useRef(() => {});
  const base = FUR_STRANDS;
  const [count, setCount] = useState(() => storedCount(base));
  const countRef = useRef(count);
  useEffect(() => {
    countRef.current = count;
    try {
      sessionStorage.setItem(COUNT_KEY, String(count));
    } catch {
      // private mode: he measures again on the next page view
    }
  }, [count]);

  // compile his shaders (fur and eyes) in the background as soon as the scene is up, so the
  // first frame on screen is not held by the compile (KHR_parallel_shader_compile where present)
  useEffect(() => {
    gl.compileAsync(scene, camera).catch(() => {});
  }, [gl, scene, camera]);

  useEffect(() => {
    const el = document.querySelector(".gufi-stage");
    stage.current = el;
    if (!el) return;
    // he moves (breath, blinks, eyes) only while the footer is on screen: each of his frames asks
    // for the next one from inside the frame (prepare, below), which keeps R3F's on-demand loop
    // drawing every display frame. (A rAF loop of our own calling invalidate() made R3F skip
    // every other frame: about 40 fps on a 60 Hz screen, read as slow, so his coat was thinned.)
    // With reduced motion he holds still, so a frame is drawn only when his box moves or resizes
    // (the canvas is fixed and the page scrolls under it), never in a loop
    const redraw = () => invalidate();
    const ro = new ResizeObserver(redraw);
    const follow = (on: boolean) => {
      if (on) {
        addEventListener("scroll", redraw, { passive: true });
        addEventListener("resize", redraw);
        ro.observe(el);
      } else {
        removeEventListener("scroll", redraw);
        removeEventListener("resize", redraw);
        ro.disconnect();
      }
    };
    const io = new IntersectionObserver(([e]) => {
      visible.current = e.isIntersecting;
      follow(false);
      const p = pace.current;
      p.settle = SETTLE_FRAMES;
      if (!e.isIntersecting) {
        invalidate(); // one last frame clears his box
        // a fuller coat he earned while on screen goes on now, out of sight
        if (p.up !== null && p.up !== countRef.current) setCount(p.up);
        p.up = null;
      } else {
        if (still) follow(true);
        // the first frame; while moving, each frame then asks for the next. Two, as his mood may have
        // changed off screen and the eyes read the expression a frame after prepare() writes it
        invalidate(2);
      }
    });
    io.observe(el);
    return () => {
      io.disconnect();
      follow(false);
      // the picture is back until he is drawn again (reduced motion toggled, or the scene leaving)
      delete document.documentElement.dataset.gufi3d;
      stopHandover.current();
      handedOver.current = false;
    };
  }, [invalidate, still]);

  useEffect(() => {
    const stop = watchHappy(
      () => visible.current,
      (happy) => {
        mood.current = { happy, since: performance.now() };
        // with reduced motion nothing else asks for frames; the eyes read the expression a frame
        // after prepare() writes it, so it takes two
        invalidate(2);
      },
    );
    return () => {
      stop();
      mood.current = { happy: false, since: -Infinity };
    };
  }, [invalidate]);

  useOverlay({
    scene,
    camera,
    // back from the game Bobby hops in with this whole canvas (opening.css), and Gufi would jump with
    // him over his own picture: the picture stays until the canvas is still
    rect: () => (visible.current && stage.current && !hoppingHome() ? stage.current.getBoundingClientRect() : null),
    prepare: (r, delta, t) => {
      // the turn follows the scroll, eased so it never steps (the frames jumped 5° at a time)
      const max = document.documentElement.scrollHeight - innerHeight;
      const start = r.top + scrollY - innerHeight;
      const p = still ? 1 : (scrollY - start) / Math.max(1, max - start);
      turn.current = still ? turnAt(1) : THREE.MathUtils.damp(turn.current, turnAt(p), 8, delta);
      const moodMs = still ? Infinity : performance.now() - mood.current.since;
      if (body.current) {
        body.current.rotation.y = turn.current;
        const breath = still ? 0 : Math.sin(t * 1.5) * 0.012;
        const hop = hopAt(!still && mood.current.happy ? moodMs : Infinity);
        const wide = (1 - breath * 0.5) * hop.width;
        body.current.position.y = hop.y;
        body.current.scale.set(wide, (1 + breath) * hop.height, wide);
      }
      if (!still && t > blinkAt.current + 0.2) blinkAt.current = t + 2.4 + Math.random() * 3.2;
      const face = faceAt(mood.current.happy, moodMs);
      expr.current.happy = face.smile ? 1 : 0;
      expr.current.open = still || face.smile || changingFace(moodMs) ? face.open : blinkOpen(t, blinkAt.current);
      // reading what is above him from side to side, and now and then looking down at you
      // (gufi-gaze.ts); with reduced motion they hold, looking up. While he is happy they stop
      // where they are, and go on from there
      const busy = mood.current.happy || changingFace(moodMs);
      if (busy) held.current += delta;
      const l = still ? { side: 0, front: 0 } : busy ? look.current : gazeAt(gaze.current, t - held.current, Math.random, look.current);
      if (eyes.current) eyes.current.rotation.y = l.side * GAZE_YAW;
      if (tilt.current) tilt.current.rotation.x = THREE.MathUtils.lerp(EYE_TILT, EYE_TILT_FRONT, l.front);

      const f = frameUpperHalf(r.width, r.height, DIST);
      camera.fov = f.fov;
      camera.aspect = r.width / r.height;
      // he rises into place with the scroll, like the rest of the closing scene
      const y = f.y + (still ? 0 : riseAt(r.top, r.height, innerHeight) * f.unitsPerPx);
      camera.position.set(0, y, DIST);
      camera.lookAt(0, y, 0);
      camera.updateProjectionMatrix();

      // quality follows the frame rate (gufi-frame.ts): thinner at once when really slow, fuller
      // only off screen, so the coat never changes in steps in front of you
      // with reduced motion frames come only on scroll, far apart: nothing to measure
      const next = still ? count : paceFrame(pace.current, delta, count, base);
      if (next !== count) setCount(next);

      if (!still) invalidate(); // the next frame (see the effect above)

      // this frame draws him: hand over from the still picture once the canvas is fully in
      if (!handedOver.current) {
        handedOver.current = true;
        stopHandover.current = whenShown(gl.domElement.closest(".mascot-canvas"), () => {
          document.documentElement.dataset.gufi3d = "on";
        });
      }
    },
  });

  return createPortal(
    <>
      <ambientLight intensity={1.7} />
      <directionalLight position={[-2, 3, 4]} intensity={1.4} />
      <group ref={body}>
        <GufiCoat radius={0.92} count={count} minY={0.1} length={0.2} width={FUR_WIDTH} color={RED} rimColor={RIM} faceTrim={0.3} seed={21} still={still} />
        {/* eyes high on the face (variant A, Gustavo 12/12): he looks up at the dock, and the outer
            group turns them across his face as he reads it; the tilt lowers them when he looks at you */}
        <group ref={eyes}>
          <group ref={tilt} rotation={[EYE_TILT, 0, 0]}>
            <group position={[0, 0.08, 1.0]}>
              {[-1, 1].map((sd) => (
                <group key={sd} position={[sd * 0.215, 0, -0.025]} rotation={[0, sd * 0.13, 0]}>
                  <Eye side={sd} color={EYES} expr={expr} felt />
                </group>
              ))}
            </group>
          </group>
        </group>
      </group>
    </>,
    scene,
  );
}
