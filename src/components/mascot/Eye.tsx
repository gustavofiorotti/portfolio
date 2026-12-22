"use client";
import { useMemo, useRef, type MutableRefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

// The eye is a flat felt shape drawn with a signed distance field. Every
// expression is a set of numbers (openness, lid angle, smile carve, chevron),
// so moving between expressions morphs the shape instead of swapping meshes.
const vertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    #ifdef FELT
      gl_Position.z -= 0.002 * gl_Position.w; // over the round locks of the footer's coat
    #endif
  }
`

const fragment = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpen;   // 1 open, ~0 closed (blink)
  uniform float uWidth;  // horizontal scale (surprise makes it rounder)
  uniform float uLidA;   // lid angle: + = angry (inner side down), - = sad (outer side down)
  uniform float uLidO;   // lid height; high = no lid
  uniform float uHappy;  // 0..1 carves the bottom into an arch (^)
  uniform float uHurt;   // 0..1 morphs into a chevron (> <)
  uniform float uSide;   // -1 left eye, 1 right eye
  varying vec2 vUv;

  float sdSeg(vec2 p, vec2 a, vec2 b) {
    vec2 pa = p - a, ba = b - a;
    float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
    return length(pa - ba * h);
  }

  #ifdef FELT
    // the still Gufi's ^ (GufiStill.tsx, the same curve): a thick arch in the oval's own box,
    // where the oval is a circle of radius 50; y up
    vec2 arch(float t) {
      float s = 1.0 - t;
      return s * s * s * vec2(-42.0, -26.0) + 3.0 * s * s * t * vec2(-32.0, 36.0) + 3.0 * s * t * t * vec2(32.0, 36.0) + t * t * t * vec2(42.0, -26.0);
    }
    float sdArch(vec2 q) {
      float d = 1e3;
      vec2 a = arch(0.0);
      for (int i = 1; i <= 12; i++) {
        vec2 b = arch(float(i) / 12.0);
        d = min(d, sdSeg(q, a, b));
        a = b;
      }
      return d - 11.0;
    }
  #endif

  void main() {
    vec2 p = (vUv - 0.5) * 0.6;
    float open = max(uOpen, 0.07);
    // oval like the logo's eyes (2.5 x 3.6), not the grok bot's straight-sided pill
    vec2 r = vec2(0.13 * uWidth, 0.188 * open);
    float d = (length(p / r) - 1.0) * min(r.x, r.y);
    // lid: cut everything above a tilted line
    float a = uLidA * uSide;
    vec2 n = vec2(-sin(a), cos(a));
    d = max(d, dot(p - vec2(0.0, uLidO), n));
    // smile: a growing circle eats the bottom, leaving an arch
    #ifdef FELT
      if (uHappy > 0.5) d = sdArch(p / r * 50.0) * min(r.x, r.y) / 50.0;
    #else
      d = max(d, -(length(p - vec2(0.0, -0.19)) - 0.19 * uHappy));
    #endif
    // hurt: blend towards a chevron pointing at the nose
    float s = uSide;
    float chev = min(sdSeg(p, vec2(0.075 * s, 0.09), vec2(-0.065 * s, 0.0)),
                     sdSeg(p, vec2(-0.065 * s, 0.0), vec2(0.075 * s, -0.09))) - 0.034;
    d = mix(d, chev, uHurt);
    float aa = fwidth(d) * 0.9 + 0.0008;
    float ink = 1.0 - smoothstep(-aa, aa, d);
    #ifdef FELT
      // a felt patch: a breath of shade on the fur around it, its lower edge a touch darker
      float alpha = max(ink, (1.0 - smoothstep(0.0, 0.03, d)) * 0.28);
      if (alpha < 0.01) discard;
      gl_FragColor = vec4(mix(vec3(0.05, 0.012, 0.006), uColor * (0.98 + 0.02 * smoothstep(-0.19, 0.05, p.y)), ink), alpha);
    #else
      if (ink < 0.01) discard;
      gl_FragColor = vec4(uColor, ink);
    #endif
    #include <colorspace_fragment>
  }
`

export type EyeShape = { open: number; width: number; lidA: number; lidO: number; happy: number; hurt: number }

const FELT = { FELT: '' }
const PLAIN = {}

/** `felt`: a patch with a soft shade on the fur around it and a drawn ^ when happy (the footer's Gufi). */
export function Eye({ side, color, expr, felt = false }: { side: number; color: string; expr: MutableRefObject<EyeShape>; felt?: boolean }) {
  const uniforms = useMemo(
    () => ({
      uColor: { value: new THREE.Color(color) },
      uOpen: { value: 1 },
      uWidth: { value: 1 },
      uLidA: { value: 0 },
      uLidO: { value: 0.3 },
      uHappy: { value: 0 },
      uHurt: { value: 0 },
      uSide: { value: side },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- created once; updated through the material below
    [],
  )
  const mat = useRef<THREE.ShaderMaterial>(null)
  // write into the material's own uniforms: the uniforms prop is copied on mount,
  // so changing the original object later would not reach the shader
  useFrame(() => {
    const e = expr.current
    const u = mat.current?.uniforms
    if (!u) return
    u.uOpen.value = e.open
    u.uWidth.value = e.width
    u.uLidA.value = e.lidA
    u.uLidO.value = e.lidO
    u.uHappy.value = e.happy
    u.uHurt.value = e.hurt
    u.uColor.value.set(color)
  })
  return (
    <mesh>
      <planeGeometry args={[0.6, 0.6]} />
      <shaderMaterial ref={mat} defines={felt ? FELT : PLAIN} vertexShader={vertex} fragmentShader={fragment} uniforms={uniforms} transparent depthWrite={false} />
    </mesh>
  )
}

// target shape for each mood; the character eases towards these every frame
export const MOODS: Record<string, EyeShape> = {
  normal: { open: 1, width: 1, lidA: 0, lidO: 0.3, happy: 0, hurt: 0 },
  feliz: { open: 1, width: 1.05, lidA: 0, lidO: 0.3, happy: 1, hurt: 0 },
  dor: { open: 1, width: 1, lidA: 0, lidO: 0.3, happy: 0, hurt: 1 },
  irritado: { open: 0.92, width: 1, lidA: 0.3, lidO: 0.11, happy: 0, hurt: 0 },
  bravo: { open: 1, width: 1.05, lidA: 0.6, lidO: 0.035, happy: 0, hurt: 0 },
  furioso: { open: 1, width: 1.12, lidA: 0.85, lidO: -0.01, happy: 0, hurt: 0 },
  triste: { open: 0.9, width: 1, lidA: -0.45, lidO: 0.06, happy: 0, hurt: 0 },
  susto: { open: 1.28, width: 1.18, lidA: 0, lidO: 0.4, happy: 0, hurt: 0 },
  sono: { open: 1, width: 1.05, lidA: 0, lidO: -0.015, happy: 0, hurt: 0 },
}
