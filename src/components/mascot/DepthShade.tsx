"use client";
/* eslint-disable react-hooks/immutability -- three.js frame loop: uniforms and refs are mutated per frame by design */
import { useFrame, useThree } from "@react-three/fiber";
import { useMemo, useRef, type MutableRefObject } from "react";
import * as THREE from "three";
import { bodyBox, frontBlocks, GHOST, MAX_SHADED, shadedBlocks, type Box } from "./depth";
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

// Rounded-rectangle coverage per pixel. The output alpha is what the canvas keeps there: 1 off
// the blocks, GHOST on them (blended as dst * srcAlpha, colour and alpha alike, which dims the
// premultiplied canvas evenly)
const FRAG = /* glsl */ `
uniform vec4 uRects[${MAX_SHADED}];
uniform float uRadii[${MAX_SHADED}];
uniform int uCount;
uniform float uHeight;
uniform float uDpr;
uniform float uGhost;
void main() {
  vec2 p = vec2(gl_FragCoord.x / uDpr, uHeight - gl_FragCoord.y / uDpr);
  float cover = 0.0;
  for (int i = 0; i < ${MAX_SHADED}; i++) {
    if (i >= uCount) break;
    vec4 r = uRects[i];
    vec2 half_ = (r.zw - r.xy) * 0.5;
    float rad = min(uRadii[i], min(half_.x, half_.y));
    vec2 q = abs(p - (r.xy + r.zw) * 0.5) - half_ + rad;
    float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - rad;
    cover = max(cover, clamp(0.5 - d * uDpr, 0.0, 1.0));
  }
  gl_FragColor = vec4(0.0, 0.0, 0.0, mix(1.0, uGhost, cover));
}`;
const VERT = /* glsl */ `void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }`;

/**
 * While Bobby runs home he passes behind the page's blocks (the rule is in depth.ts). After the
 * overlays and Bobby are drawn (Overlays, priority 1), this pass dims the canvas to a ghost over
 * every block he is behind. It is drawn into the same frame, with the blocks read in that frame:
 * no mask image to load (the CSS mask did that asynchronously in WebKit and Gecko, and he
 * vanished while the page scrolled), and the shade never trails the blocks.
 */
export function DepthShade({ th, layout }: { th: MutableRefObject<Throw>; layout: MutableRefObject<Layout> }) {
  const gl = useThree((s) => s.gl);
  const front = useRef<Set<Element> | null>(null);
  const pass = useMemo(() => {
    const material = new THREE.ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: FRAG,
      uniforms: {
        uRects: { value: Array.from({ length: MAX_SHADED }, () => new THREE.Vector4()) },
        uRadii: { value: new Array<number>(MAX_SHADED).fill(0) },
        uCount: { value: 0 },
        uHeight: { value: 0 },
        uDpr: { value: 1 },
        uGhost: { value: GHOST },
      },
      blending: THREE.CustomBlending,
      blendEquation: THREE.AddEquation,
      blendSrc: THREE.ZeroFactor,
      blendDst: THREE.SrcAlphaFactor,
      blendSrcAlpha: THREE.ZeroFactor,
      blendDstAlpha: THREE.SrcAlphaFactor,
      depthTest: false,
      depthWrite: false,
      transparent: true,
    });
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
    quad.frustumCulled = false;
    const scene = new THREE.Scene();
    scene.add(quad);
    return { scene, camera: new THREE.OrthographicCamera(), material };
  }, []);

  useFrame((state) => {
    if (th.current.mode !== "running") {
      front.current = null; // the next run decides again where he landed
      return;
    }
    const { width: W, height: H } = state.size;
    const blocks = readBlocks(H);
    const L = layout.current;
    const now = frontBlocks(front.current, blocks, bodyBox(L.headX, L.headY, PPU));
    front.current = now;
    const shaded = shadedBlocks(blocks, now, W, H);
    if (shaded.length === 0) return;
    const u = pass.material.uniforms;
    shaded.forEach((b, i) => {
      u.uRects.value[i].set(b.left, b.top, b.right, b.bottom);
      u.uRadii.value[i] = b.radius;
    });
    u.uCount.value = shaded.length;
    u.uHeight.value = H;
    u.uDpr.value = gl.getPixelRatio();
    gl.render(pass.scene, pass.camera);
  }, 2);

  return null;
}
