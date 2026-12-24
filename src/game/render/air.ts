import * as THREE from "three";
import { CEILING, type Cookie } from "./cookie";

/** Lamps lit at the same time: the nearest ones win (index.ts). */
export const LAMPS = 4;

/** One set of uniform objects shared by every material: written once a frame, read by all. */
export type AirUniforms = ReturnType<typeof airUniforms>;

export function airUniforms(cookie: Cookie, noise: THREE.Texture, shadow: THREE.Texture) {
  return {
    uLow: { value: new THREE.Color() },
    uHigh: { value: new THREE.Color() },
    uKey: { value: new THREE.Color() },
    uShaft: { value: 0 },
    uDir: { value: new THREE.Vector3(0, 1, 0) },
    uDensity: { value: 0.07 },
    uLight: { value: 1 },
    uTime: { value: 0 },
    /** Height of the floor under the camera: the mist lies on it. */
    uFloor: { value: 0 },
    uView: { value: new THREE.Vector2(1, 1) },
    uCookie: { value: cookie.texture },
    uCookieBox: { value: cookie.box },
    uNoise: { value: noise },
    uShadow: { value: shadow },
    uShadowMat: { value: new THREE.Matrix4() },
    uLampPos: { value: Array.from({ length: LAMPS }, () => new THREE.Vector4(0, 0, 0, 1)) },
    uLampColor: { value: Array.from({ length: LAMPS }, () => new THREE.Color(0, 0, 0)) },
    /** Gufi's ball (center, radius): the soft dark he leaves on what he touches. */
    uBall: { value: new THREE.Vector4(0, 0, 0, 0.5) },
    /** The dark that hunts him: where its front is across the screen (0..1), meters per screen width, how much of it there is, and the world x of the screen's left edge. */
    /** Where Gufi is: across and up the screen (0..1), the screen's aspect, and his world x. The light comes back from him outwards. */
    uDawn: { value: new THREE.Vector4(0.5, 0.5, 1, 0) },
    uDark: { value: new THREE.Vector4(0, 1, 0, 0) },
    /** Which way it runs: 1 = comes from the left. */
    uDarkWay: { value: 1 },
    /** What it cannot pass: across the screen (0..1), how high up its lower edge is, how much gets through; w: 0 = there is none, 1 = open, 2 = shut, and nothing is afraid on this side any more. */
    uDarkWall: { value: new THREE.Vector4(0, 0, 0, 0) },
    /** 0..1: the picture going to white, for the one cut there is. */
    uWhite: { value: 0 },
  };
}

/** The part a vertex shader can also use: how much light reaches a point. */
export const OPENING = /* glsl */ `
  uniform vec3 uLow, uHigh, uKey, uDir;
  uniform float uShaft, uDensity, uLight, uTime, uFloor;
  uniform vec2 uView;
  uniform sampler2D uCookie, uNoise;
  uniform vec4 uCookieBox, uDawn;
  uniform highp sampler2DShadow uShadow;
  uniform mat4 uShadowMat;
  uniform vec4 uLampPos[${LAMPS}];
  uniform vec3 uLampColor[${LAMPS}];

  float grain(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }

  // the gaps overhead do not all wake at once: one beam, then another, the nearest to him first
  float woken(float x) {
    if (uLight >= 1.0) return 1.0;
    float c = x * 0.3, i = floor(c), f = fract(c);
    float n = mix(fract(sin(i * 12.99) * 437.5), fract(sin((i + 1.0) * 12.99) * 437.5), f * f * (3.0 - 2.0 * f));
    float t = min(0.78, 0.12 + abs(x - uDawn.w - 2.0) * 0.03 + n * 0.34);
    return smoothstep(t, t + 0.16, uLight);
  }
  // how much of the light above reaches p through the gaps in the ceiling
  // (blur: mip level; the shafts read it soft, so a few steps are enough to look smooth)
  float gapsAt(vec3 p, float blur) {
    vec2 q = p.xz + uDir.xz * ((${CEILING.toFixed(1)} - p.y) / uDir.y);
    vec2 uv = (q - uCookieBox.xy) * uCookieBox.zw;
    return textureLod(uCookie, uv, blur).r * woken(q.x);
  }
  float gaps(vec3 p) { return gapsAt(p, 0.0); }
  float unshadowed(vec3 p) {
    vec3 s = (uShadowMat * vec4(p, 1.0)).xyz;
    if (any(lessThan(s, vec3(0.001))) || any(greaterThan(s, vec3(0.999)))) return 1.0;
    return textureLod(uShadow, s, 0.0);
  }
`;

/**
 * Air shared by every material. There is no post-processing pass: haze, light shafts, vignette and
 * dithering are part of each fragment, so the frame is drawn once, straight to the screen.
 * The shafts are marched from the eye to the fragment through the ceiling's gaps and the shadow
 * map, which is why whatever crosses a beam cuts it.
 */
export const AIR = /* glsl */ `
  ${OPENING}
  float unshadowedSoft(vec3 p) {
    vec3 s = (uShadowMat * vec4(p, 1.0)).xyz;
    if (any(lessThan(s, vec3(0.004))) || any(greaterThan(s, vec3(0.996)))) return 1.0;
    float a = grain(gl_FragCoord.xy) * 6.2831, r = 0.0021;
    vec2 u = vec2(cos(a), sin(a)) * r, v = vec2(-u.y, u.x);
    return (textureLod(uShadow, vec3(s.xy + u, s.z), 0.0) + textureLod(uShadow, vec3(s.xy - u, s.z), 0.0)
          + textureLod(uShadow, vec3(s.xy + v, s.z), 0.0) + textureLod(uShadow, vec3(s.xy - v, s.z), 0.0)) * 0.25;
  }

  // in screen heights from him
  float fromHim(vec2 screen) { return length((screen - uDawn.xy) * vec2(uDawn.z, 1.0)); }
  // what the dark lets through: at first only a little round him, then wider and wider
  float dawn(vec2 screen) {
    if (uLight >= 1.0) return 1.0;
    float reach = 0.2 + uLight * uLight * 1.6 + uLight * 0.35;
    float k = 1.0 - smoothstep(reach * 0.15, reach, fromHim(screen));
    return mix(k * k * (0.6 + 0.4 * uLight), 1.0, smoothstep(0.55, 1.0, uLight));
  }

  // a beam that has woken shows through the dark around it, before the rest of the place does
  float piercing(vec2 screen) { return uLight >= 1.0 ? 1.0 : mix(1.0, 0.75 / max(dawn(screen), 0.14), 1.0 - uLight); }

  // the haze behind everything: brighter up where the light comes from, uneven, never a flat gradient
  vec3 haze(vec2 screen) {
    float up = smoothstep(-0.15, 1.05, screen.y);
    vec3 c = mix(uLow, uHigh, up * up * 0.75 + up * 0.25);
    vec2 g = (screen - vec2(0.5 + uDir.x * 0.5, 1.02)) * vec2(1.0, 1.25);
    c += uKey * 0.13 * exp(-dot(g, g) * 5.0);
    // the far end of the place is the last thing to show; the haze next to him, one of the first
    if (uLight < 1.0) {
      float d = fromHim(screen) / 0.42;
      c *= max(smoothstep(0.4, 1.0, uLight), exp(-d * d) * smoothstep(0.05, 0.45, uLight) * 0.55);
    }
    return c;
  }

  vec3 shafts(vec3 p) {
    vec3 ray = p - cameraPosition;
    float t0 = clamp((3.6 - cameraPosition.z) / ray.z, 0.0, 1.0);
    float t1 = min(1.0, (-15.0 - cameraPosition.z) / ray.z);
    if (t1 <= t0) return vec3(0.0);
    float stepT = (t1 - t0) / float(STEPS);
    float t = t0 + stepT * (0.28 + 0.44 * grain(gl_FragCoord.xy + 17.0));
    float sum = 0.0;
    for (int i = 0; i < STEPS; i++) {
      vec3 q = cameraPosition + ray * t;
      sum += gapsAt(q, 3.0) * unshadowed(q) * smoothstep(-1.5, 7.0, q.y - uFloor);
      t += stepT;
    }
    return uKey * (sum * stepT * length(ray) * uShaft * 0.021 * piercing(gl_FragCoord.xy / uView));
  }

  // how much is left of anything far below where he stands: all of it goes out, air included, little
  // by little, so nothing is ever covered at once when he climbs. Measured where the sight crosses the way
  float sunk(vec3 p) {
    vec3 ray = p - cameraPosition;
    float y = cameraPosition.y - ray.y * cameraPosition.z / ray.z;
    float k = 1.0 - smoothstep(2.0, 9.0, uFloor - y);
    return k * k;
  }

  // haze by depth, mist on the floor, the dark near the lens, and the shafts in front
  vec3 through(vec3 col, vec3 p) {
    vec2 screen = gl_FragCoord.xy / uView;
    float back = max(0.0, -1.2 - p.z);
    float fog = 1.0 - exp(-back * uDensity);
    vec2 drift = vec2(p.x * 0.035 - uTime * 0.012, p.y * 0.09 + p.z * 0.05);
    float mist = texture2D(uNoise, drift).g;
    fog = max(fog, (1.0 - exp(-back * 0.5)) * exp(-max(0.0, p.y - uFloor + 0.4) * 0.75) * smoothstep(0.25, 0.8, mist) * 0.75);
    col *= 1.0 - smoothstep(1.4, 4.0, p.z) * 0.72;
    return (mix(col, haze(screen), fog) + shafts(p)) * sunk(p);
  }

  uniform vec4 uDark, uDarkWall;
  uniform float uDarkWay, uWhite;
  // what is left of the light at this pixel: nothing behind the front, a torn, crawling edge, and a
  // stretch ahead of it where the light already falters
  float spared(vec2 screen) {
    if (uDark.z <= 0.0) return 1.0;
    float d = (screen.x - uDark.x) * uDark.y * uDarkWay;
    vec2 q = vec2(uDark.w + screen.x * uDark.y, screen.y * 6.0);
    float slow = texture2D(uNoise, q * vec2(0.05, 0.07) + vec2(uTime * 0.03, uTime * 0.05)).g;
    float fine = texture2D(uNoise, q * vec2(0.16, 0.05) + vec2(uTime * 0.16, -uTime * 0.04)).r;
    // it reaches further along the ceiling and the floor than through the middle
    float reach = (slow - 0.5) * 5.0 + (fine - 0.5) * 2.6 + pow(abs(screen.y - 0.5) * 2.0, 3.0) * (5.0 + slow * 5.0);
    float k = smoothstep(-0.9, 2.2, d - reach);
    float falter = 1.0 - 0.38 * exp(-max(d, 0.0) * 0.4) * step(0.5, fract(sin(floor(uTime * 13.0) * 12.9898) * 43758.5453));
    // and the lights ahead of it already fail
    float fear = 1.0 - 0.45 * exp(-max(d, 0.0) * 0.09);
    float left = mix(1.0, mix(0.012, 1.0, k * k) * falter * fear, uDark.z);
    if (uDarkWall.w <= 0.0) return left;
    float safe = mix(1.0, mix(falter * fear, 1.0, uDarkWall.w - 1.0), uDark.z);
    // on the other side of the steel there is none of it, but for what a blow squeezes through along its edge
    float past = (screen.x - uDarkWall.x) * uDark.y * uDarkWay;
    float seep = uDarkWall.z * max(0.0, fine * 3.4 - 1.5);
    return mix(left, safe, smoothstep(seep, seep + 0.12, past) * step(uDarkWall.y, screen.y));
  }

  vec4 finishAt(vec3 col, float alpha, float power) {
    col *= spared(gl_FragCoord.xy / uView);
    vec2 v = gl_FragCoord.xy / uView - 0.5;
    col *= power * (1.0 - dot(v, v) * 0.85);
    // gentle shoulder, so the shafts never clip to a flat white
    col = col * (1.0 + col * 0.16) / (1.0 + col * 0.62);
    col = mix(pow(max(col, 0.0), vec3(0.4545)), vec3(0.96, 0.945, 0.91), uWhite);
    // half a step of noise after encoding: dark gradients without bands
    float n = grain(gl_FragCoord.xy + 5.588238 * mod(floor(uTime * 24.0), 64.0));
    // (and none on what is truly black: lights out is #000)
    return vec4(col + (n - 0.5) * 0.014 * min(1.0, dot(col, vec3(20.0))), alpha);
  }
  vec4 finish(vec3 col, float alpha) { return finishAt(col, alpha, dawn(gl_FragCoord.xy / uView)); }

  vec3 lamps(vec3 p, vec3 n) {
    vec3 sum = vec3(0.0);
    for (int i = 0; i < ${LAMPS}; i++) {
      vec3 d = uLampPos[i].xyz - p;
      float r = length(d), k = clamp(1.0 - r / uLampPos[i].w, 0.0, 1.0);
      sum += uLampColor[i] * k * k * (0.25 + 0.75 * max(dot(n, d / max(r, 0.001)), 0.0));
    }
    return sum;
  }
`;
