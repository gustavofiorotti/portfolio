"use client";
/* eslint-disable react-hooks/immutability -- three.js frame loop: uniforms and refs are mutated per frame by design */
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type MutableRefObject } from "react";
import * as THREE from "three";
import { bodyBox, fadeToward, FADE_GONE, frontBlocks, MAX_SHADED, shadedBlocks, type Box } from "./depth";
import { PPU } from "./ppu";
import type { Throw } from "./throw";
import type { Layout } from "./ViewRig";

/** Page blocks he can pass behind: every opaque card and panel (ProjectCard, GitHub, About and its tiles). */
const BLOCKS = "[data-bobby-block]";
const radii = new WeakMap<Element, number>();

function readBlocks(height: number): Map<Element, Box> {
  const blocks = new Map<Element, Box>();
  document.querySelectorAll<HTMLElement>(BLOCKS).forEach((el) => {
    const b = el.getBoundingClientRect();
    if (b.bottom < 0 || b.top > height) return;
    let radius = radii.get(el);
    if (radius === undefined) radii.set(el, (radius = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0));
    blocks.set(el, { left: b.left, top: b.top, right: b.right, bottom: b.bottom, radius });
  });
  return blocks;
}

/**
 * The frosted glass, matched to the social dock's (globals.css .glass: blur(20px) saturate(180%)
 * over a --glass tint): BLUR is the gaussian's spread (CSS blur radius = its standard deviation),
 * KEEP how much of him the glass lets through, TINT the glass colour and its share. The card's
 * text sits under the canvas, so KEEP and TINT are what keep it readable while he passes.
 */
const GLASS = { BLUR: 20, KEEP: 0.5, SATURATE: 1.8, TINT: { light: [0.98, 0.98, 0.976, 0.55], dark: [0.114, 0.106, 0.098, 0.5] } };
const TAPS = 48;
/** Around the wall switch's button, kept out of the glass: its plate and its shadow, in CSS px. */
const SWITCH_PAD = 14;
/** His body, hands and fur around the body's centre, in world units: the pass's scissor box. */
const REACH = 1.8;

// For each pixel: how much it lies on a block he is behind (rounded-rectangle coverage times that
// block's fade amount, k). There the canvas (a copy of this frame: Bobby and the overlays) is
// redrawn blurred, saturated and lightly tinted, as much as k says; everywhere else nothing is drawn
const FRAG = /* glsl */ `
uniform sampler2D uFrame;
uniform vec2 uTexel;
uniform vec4 uRects[${MAX_SHADED}];
uniform float uRadii[${MAX_SHADED}];
uniform float uAmounts[${MAX_SHADED}];
uniform int uCount;
uniform float uHeight;
uniform float uDpr;
uniform float uBlur;
uniform float uKeep;
uniform float uSaturate;
uniform vec4 uTint;
uniform vec4 uKeepOut;
#define SWITCH_PAD ${SWITCH_PAD}.0
float boxDist(vec2 p, vec4 r, float radius) {
  vec2 half_ = (r.zw - r.xy) * 0.5;
  float rad = min(radius, min(half_.x, half_.y));
  vec2 q = abs(p - (r.xy + r.zw) * 0.5) - half_ + rad;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - rad;
}
void main() {
  vec2 p = vec2(gl_FragCoord.x / uDpr, uHeight - gl_FragCoord.y / uDpr);
  float k = 0.0;
  for (int i = 0; i < ${MAX_SHADED}; i++) {
    if (i >= uCount) break;
    float d = boxDist(p, uRects[i], uRadii[i]);
    k = max(k, clamp(0.5 - d * uDpr, 0.0, 1.0) * uAmounts[i]);
  }
  // the wall switch is drawn in this canvas too, and it is never behind a card: left as drawn
  k *= clamp(0.5 + boxDist(p, uKeepOut, SWITCH_PAD) * uDpr, 0.0, 1.0);
  if (k < 0.002) discard;
  // the glass fogs up with k: a crossfade from the sharp frame read as sharp until the very end,
  // so the blur radius, the tint and what the glass holds back all grow with it instead
  vec2 uv = gl_FragCoord.xy * uTexel;
  // weights exp(-2 rr^2) over a disc of radius R make a gaussian of deviation R / 2
  float R = 2.0 * uBlur * uDpr * k;
  vec4 acc = vec4(0.0);
  float wsum = 0.0;
  // gaussian-weighted golden-angle spiral in one pass, turned per pixel (interleaved gradient
  // noise) so the sparse taps of a wide blur leave a fine grain, not copies of his eyes
  float spin = 6.2832 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  for (int j = 0; j < ${TAPS}; j++) {
    float f = float(j) + 0.5;
    float rr = sqrt(f / ${TAPS}.0);
    float a = f * 2.39996 + spin;
    float w = exp(-2.0 * rr * rr);
    acc += texture2D(uFrame, uv + vec2(cos(a), sin(a)) * rr * R * uTexel) * w;
    wsum += w;
  }
  vec4 b = acc / wsum;
  // the canvas is premultiplied: work on straight colour, then premultiply back
  vec3 c = b.a > 0.001 ? b.rgb / b.a : vec3(0.0);
  float luma = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = mix(vec3(luma), c, mix(1.0, uSaturate, k));
  c = mix(c, uTint.rgb, uTint.a * k);
  float keep = mix(1.0, uKeep, k);
  gl_FragColor = vec4(clamp(c, 0.0, 1.0) * b.a * keep, b.a * keep);
}`;
const VERT = /* glsl */ `void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }`;

/**
 * While Bobby runs home he passes behind the page's blocks (the rule is in depth.ts) and is seen
 * through them as through frosted glass. After the overlays and Bobby are drawn (Overlays,
 * priority 1), this pass copies the frame and redraws it, frosted, over every block he is behind,
 * with the blocks read in this same frame: nothing for the browser to load or composite later
 * (a CSS mask image did that asynchronously in WebKit and Gecko, and he vanished while the page
 * scrolled). Each block's glass fades in and out (fadeToward), when he sets off, when he gets
 * home and when a block comes into the rule or leaves it.
 */
export function DepthShade({ th, layout }: { th: MutableRefObject<Throw>; layout: MutableRefObject<Layout> }) {
  const gl = useThree((s) => s.gl);
  const invalidate = useThree((s) => s.invalidate);
  const front = useRef<Set<Element> | null>(null);
  const amounts = useRef(new Map<Element, number>());
  const pass = useMemo(() => {
    const material = new THREE.ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: FRAG,
      uniforms: {
        uFrame: { value: null },
        uTexel: { value: new THREE.Vector2() },
        uRects: { value: Array.from({ length: MAX_SHADED }, () => new THREE.Vector4()) },
        uRadii: { value: new Array<number>(MAX_SHADED).fill(0) },
        uAmounts: { value: new Array<number>(MAX_SHADED).fill(0) },
        uCount: { value: 0 },
        uHeight: { value: 0 },
        uDpr: { value: 1 },
        uBlur: { value: GLASS.BLUR },
        uKeep: { value: GLASS.KEEP },
        uSaturate: { value: GLASS.SATURATE },
        uTint: { value: new THREE.Vector4() },
        uKeepOut: { value: new THREE.Vector4(-1e4, -1e4, -1e4, -1e4) },
      },
      blending: THREE.NoBlending,
      depthTest: false,
      depthWrite: false,
    });
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
    quad.frustumCulled = false;
    const scene = new THREE.Scene();
    scene.add(quad);
    return {
      scene, camera: new THREE.OrthographicCamera(), material, geometry: quad.geometry,
      size: new THREE.Vector2(), frame: null as THREE.FramebufferTexture | null, saved: new THREE.Vector4(),
    };
  }, []);
  useEffect(
    () => () => {
      pass.frame?.dispose();
      pass.material.dispose();
      pass.geometry.dispose();
    },
    [pass],
  );

  useFrame((state, delta) => {
    const running = th.current.mode === "running";
    if (!running) front.current = null; // the next run decides again where he landed
    if (!running && amounts.current.size === 0) return;

    const { width: W, height: H } = state.size;
    const blocks = readBlocks(H);
    const targets = new Map<Element, number>();
    if (running) {
      const L = layout.current;
      const now = frontBlocks(front.current, blocks, bodyBox(L.headX, L.headY, PPU));
      front.current = now;
      for (const key of blocks.keys()) targets.set(key, now.has(key) ? 0 : 1);
    }
    if (fadeToward(amounts.current, targets, delta) < FADE_GONE) return;
    if (!running) invalidate(); // still fading out at home: ask for the next frame
    const shaded = shadedBlocks(blocks, amounts.current, W, H);
    if (shaded.length === 0) return;

    // a copy of this frame to blur from, as big as the drawing buffer
    gl.getDrawingBufferSize(pass.size);
    if (!pass.frame || pass.frame.image.width !== pass.size.x || pass.frame.image.height !== pass.size.y) {
      pass.frame?.dispose();
      pass.frame = new THREE.FramebufferTexture(pass.size.x, pass.size.y);
      pass.frame.minFilter = pass.frame.magFilter = THREE.LinearFilter;
    }
    gl.copyFramebufferToTexture(pass.frame);

    const u = pass.material.uniforms;
    shaded.forEach(({ box, amount }, i) => {
      u.uRects.value[i].set(box.left, box.top, box.right, box.bottom);
      u.uRadii.value[i] = box.radius;
      u.uAmounts.value[i] = amount;
    });
    u.uCount.value = shaded.length;
    const sw = document.querySelector(".mascot-switch")?.getBoundingClientRect();
    if (sw && sw.width > 0) u.uKeepOut.value.set(sw.left - SWITCH_PAD, sw.top - SWITCH_PAD, sw.right + SWITCH_PAD, sw.bottom + SWITCH_PAD);
    else u.uKeepOut.value.set(-1e4, -1e4, -1e4, -1e4);
    u.uFrame.value = pass.frame;
    u.uTexel.value.set(1 / pass.size.x, 1 / pass.size.y);
    u.uHeight.value = H;
    u.uDpr.value = gl.getPixelRatio();
    const tint = document.documentElement.dataset.theme === "dark" ? GLASS.TINT.dark : GLASS.TINT.light;
    u.uTint.value.set(tint[0], tint[1], tint[2], tint[3]);
    // only around him (and the blur's reach): the rest of a big card never runs the 48 taps.
    // At home ViewRig scissors his stage box and only that part is redrawn: stay inside it, or the
    // glass would be laid again, frame after frame, over pixels that were not
    const L = layout.current;
    const half = REACH * PPU + 2 * GLASS.BLUR + 2;
    const cx = L.headX, cy = L.headY + 1.3 * PPU;
    let x0 = cx - half, x1 = cx + half, y0 = H - (cy + half), y1 = H - (cy - half); // from the bottom
    const scissored = gl.getScissorTest();
    gl.getScissor(pass.saved);
    if (scissored) {
      const s = pass.saved;
      x0 = Math.max(x0, s.x); y0 = Math.max(y0, s.y);
      x1 = Math.min(x1, s.x + s.z); y1 = Math.min(y1, s.y + s.w);
    }
    if (x1 > x0 && y1 > y0) {
      gl.setScissorTest(true);
      gl.setScissor(x0, y0, x1 - x0, y1 - y0);
      gl.render(pass.scene, pass.camera);
      gl.setScissor(pass.saved);
      gl.setScissorTest(scissored);
    }
  }, 2);

  return null;
}
