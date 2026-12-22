import * as THREE from "three";

/**
 * The footer Gufi's coat (GufiCoat.tsx): real ribbons in one draw call, like Bobby's (Strands.tsx), with
 * the same light, but each lock is shaded round instead of flat, the skin under it takes the same light
 * (so a gap never reads as a dark speck), and it costs half: position and tangent come from one
 * evaluation of the curve instead of three, and no fur grows below the page's edge.
 */

/** Ribbon segments per strand. */
const SEG = 5;
/** The two-tone coat, as on the logo: a red face inside a darker ring. */
const COLOR = /* glsl */ `
  uniform vec3 uColor, uTipColor, uRimColor;
  const vec3 L = normalize(vec3(-0.45, 0.85, 0.6));
  vec3 coatColor(float front, float t) {
    vec3 face = mix(uColor, uTipColor, t * 0.5), ring = uRimColor * mix(1.0, 1.15, t);
    return mix(ring, face, smoothstep(0.47, 0.67, front));
  }
  float side(vec3 n) { return mix(0.74, 1.1, smoothstep(-0.6, 0.8, dot(n, L))); }`;

export const furVertex = /* glsl */ `
  attribute float aT;    // 0 at the root, 1 at the tip
  attribute float aSide; // -1 / 1, the two edges of the ribbon
  attribute vec3 aDir;   // root direction on the unit sphere
  attribute vec3 aB1;    // across the root: the curl turns in the plane of aB1 and cross(aDir, aB1)
  attribute vec4 aRnd;   // length, curl phase, width, shade
  uniform float uRadius, uLength, uWidth, uTime, uFaceTrim;
  varying float vT, vShade, vSide;
  varying vec3 vTan, vNor, vView, vDir;
  void main() {
    float t = aT, tt = t * t;
    // the face is trimmed short, so the felt eyes sit on top
    float len = uLength * aRnd.x * mix(1.0, uFaceTrim, smoothstep(0.3, 0.75, aDir.z));
    vec3 b2 = cross(aDir, aB1);
    float c = aRnd.y * 6.2831 + t * 2.5, cc = cos(c), sc = sin(c);
    vec3 wind = vec3(sin(uTime * 1.4 + aDir.y * 6.0), 0.0, cos(uTime * 1.1 + aDir.x * 6.0)) * 0.06;
    vec3 bow = vec3(0.0, -0.45, 0.0) + wind + (aB1 * cc + b2 * sc) * 0.3;
    vec3 p = aDir * (uRadius + len * t) + bow * tt * len;
    // the curve's own derivative: the tangent without evaluating the strand twice more
    vec3 d = (aDir + bow * 2.0 * t + (b2 * cc - aB1 * sc) * 0.75 * tt) * len;
    vec4 w = modelMatrix * vec4(p, 1.0);
    vec3 T = normalize(mat3(modelMatrix) * d), V = normalize(cameraPosition - w.xyz);
    w.xyz += normalize(cross(T, V)) * aSide * uWidth * aRnd.z * (1.0 - t * 0.92);
    vT = t; vShade = aRnd.w; vSide = aSide;
    vTan = T; vView = V; vDir = aDir; vNor = mat3(modelMatrix) * aDir;
    gl_Position = projectionMatrix * viewMatrix * w;
  }`;

export const furFragment = /* glsl */ `
  ${COLOR}
  const float ROUND = 0.6; // how round each lock is shaded: he is big enough on screen for it to show
  varying float vT, vShade, vSide;
  varying vec3 vTan, vNor, vView, vDir;
  void main() {
    vec3 T = normalize(vTan), G = normalize(vNor), S = normalize(cross(T, vView));
    // a round lock: its normal turns from one edge of the ribbon to the other
    vec3 R = cross(S, T) * sqrt(1.0 - vSide * vSide * 0.8) + S * vSide * 0.9;
    vec3 N = normalize(G * 1.15 + R * ROUND);
    // Kajiya-Kay: light along the strand's tangent, what makes hair read as hair
    float tl = dot(T, L), diff = sqrt(max(0.0, 1.0 - tl * tl));
    float wrap = clamp(dot(N, L) * 0.5 + 0.5, 0.0, 1.0) * side(G);
    float th = dot(normalize(T - G * 0.18), normalize(L + vView));
    float spec = pow(sqrt(max(0.0, 1.0 - th * th)), 20.0);
    // roots sit in the shadow of the coat, tips catch the light
    float ao = mix(mix(0.62, 0.46, ROUND), 1.0, smoothstep(0.0, 0.85, vT));
    vec3 base = coatColor(vDir.z, vT) * mix(mix(0.93, 0.82, ROUND), mix(1.06, 1.14, ROUND), vShade);
    vec3 col = base * (0.23 + 0.95 * mix(diff, 1.0, 0.3) * wrap) * ao;
    // the shine keeps the coat's own colour (a white one turned his flanks grey)
    col += (base * mix(0.2, 0.5, ROUND) + vec3(0.02)) * spec * wrap * vT * ao;
    col += base * pow(1.0 - abs(dot(G, vView)), 3.0) * 0.16 * vT * ao;
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }`;

export const skinVertex = /* glsl */ `
  varying vec3 vN, vDir;
  void main() {
    vN = mat3(modelMatrix) * normal;
    vDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }`;

export const skinFragment = /* glsl */ `
  ${COLOR}
  varying vec3 vN, vDir;
  void main() {
    vec3 n = normalize(vN);
    float w = clamp(dot(n, L) * 0.5 + 0.5, 0.0, 1.0) * side(n);
    gl_FragColor = vec4(coatColor(vDir.z, 0.0) * (0.24 + 0.72 * w) * 0.66, 1.0);
    #include <colorspace_fragment>
  }`;

/** `count` strands spread over the whole ball; only the ones rooted above `minY` (unit sphere) are grown. */
export function coatGeometry(count: number, seed: number, minY: number) {
  const g = new THREE.InstancedBufferGeometry();
  const t: number[] = [];
  const side: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= SEG; i++) {
    t.push(i / SEG, i / SEG);
    side.push(-1, 1);
    if (i < SEG) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  g.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(t.length * 3), 3));
  g.setAttribute("aT", new THREE.Float32BufferAttribute(t, 1));
  g.setAttribute("aSide", new THREE.Float32BufferAttribute(side, 1));
  g.setIndex(idx);
  let s = seed;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const dir = new Float32Array(count * 3);
  const across = new Float32Array(count * 3);
  const random = new Float32Array(count * 4);
  let n = 0;
  for (let i = 0; i < count; i++) {
    // even spread over the sphere (Fibonacci) with a little jitter
    const y = 1 - ((i + 0.5) / count) * 2;
    const q = Math.sqrt(1 - y * y);
    const th = i * 2.399963 + rnd() * 0.3;
    const x = Math.cos(th) * q;
    const z = Math.sin(th) * q;
    const r = [0.72 + rnd() * 0.28, rnd(), 0.7 + rnd() * 0.6, rnd()];
    if (y < minY) continue;
    dir.set([x, y, z], n * 3);
    // cross(dir, up), and another axis near the pole, where that one vanishes
    if (q > 0.31) across.set([-z / q, 0, x / q], n * 3);
    else across.set([0, z / Math.hypot(z, y), -y / Math.hypot(z, y)], n * 3);
    random.set(r, n * 4);
    n++;
  }
  g.setAttribute("aDir", new THREE.InstancedBufferAttribute(dir.slice(0, n * 3), 3));
  g.setAttribute("aB1", new THREE.InstancedBufferAttribute(across.slice(0, n * 3), 3));
  g.setAttribute("aRnd", new THREE.InstancedBufferAttribute(random.slice(0, n * 4), 4));
  g.instanceCount = n;
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 2);
  return g;
}
