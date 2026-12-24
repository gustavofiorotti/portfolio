import * as THREE from "three";
import { AIR, type AirUniforms } from "./air";
import { MAX_GLOW } from "./builder";

/**
 * The only material of the scenery: colour, glow and shine come from vertex attributes
 * (builder.ts), so a whole section is one draw call.
 */
const vertex = /* glsl */ `
  attribute vec4 aSurface; // glow, shine, wear, and how far inside the ground
  varying vec3 vP, vN, vC, vS;
  varying float vDeep;
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    vP = w.xyz;
    vN = mat3(modelMatrix) * normal;
    // packed by builder.ts
    vC = color.rgb * color.rgb;
    vDeep = aSurface.w;
    vS = aSurface.xyz * vec3(${MAX_GLOW.toFixed(1)}, 1.0, 1.0);
    gl_Position = projectionMatrix * viewMatrix * w;
  }`;

const fragment = /* glsl */ `
  ${AIR}
  uniform vec4 uBall;
  varying vec3 vP, vN, vC, vS;
  varying float vDeep;
  #ifdef FADES
  uniform float uGone;
  #endif
  void main() {
    #ifdef FADES
    if (grain(gl_FragCoord.xy) < uGone) discard;
    #endif
    // inside the ground no light gets: a quarter of the screen that needs none worked out
    vec3 inside = vec3(0.0116, 0.0144, 0.0168) * mix(uLow, uHigh, 0.2) * 0.16 * sunk(vP);
    if (vDeep > 0.99) {
      gl_FragColor = finish(inside, 1.0);
      return;
    }
    vec3 n = normalize(vN), v = normalize(cameraPosition - vP);
    vec3 a = abs(n);
    vec2 uv = a.y > 0.6 ? vP.xz : (a.x > 0.6 ? vP.zy : vP.xy);
    vec2 stain = texture2D(uNoise, uv * 0.11).rg;
    float fine = texture2D(uNoise, uv * vec2(0.9, 0.62)).r;
    vec3 base = vC * (1.0 + (stain.r - 0.5) * 1.1 * vS.z + (fine - 0.5) * 0.7 * vS.z);

    float facing = dot(n, uDir);
    float open = gaps(vP);
    float key = max(facing, 0.0);
    if (key > 0.0) key *= open * unshadowedSoft(vP + n * 0.05);
    key *= piercing(gl_FragCoord.xy / uView);
    // light bounced by the lit floor and the bright haze behind: what draws the edges of a dark shape
    float edge = pow(clamp(1.0 - dot(n, v), 0.0, 1.0), 3.0);
    vec3 fill = mix(uLow * 0.4, uHigh * 0.42, n.y * 0.5 + 0.5) * (0.75 + 0.25 * stain.g);
    fill += uHigh * edge * 0.35 * smoothstep(-0.3, 0.6, facing);

    // Gufi's soft contact dark
    vec3 d = uBall.xyz - vP;
    float r2 = dot(d, d);
    float ao = 1.0 - clamp(max(dot(n, d / sqrt(r2)), 0.0) * uBall.w * uBall.w / r2 * 1.15, 0.0, 0.88);

    vec3 col = base * (fill * ao + uKey * key + lamps(vP, n) * ao);
    // worn floors take a dim, broken reflection of the haze
    vec3 h = normalize(uDir + v);
    float wet = vS.y * smoothstep(0.3, 0.8, stain.g);
    col += (uHigh * 0.5 * pow(clamp(1.0 - dot(n, v), 0.0, 1.0), 2.5) * ao + uKey * pow(max(dot(n, h), 0.0), 40.0) * open * 0.5) * wet;
    col += vC * vS.x;
    float lit = 1.0 - vDeep;
    gl_FragColor = finish(mix(inside, through(col, vP), vDeep > 0.0 ? lit * lit * (3.0 - 2.0 * lit) : 1.0), 1.0);
  }`;

/** `fades`: dissolves with `uGone` 0..1, which the caller adds to the uniforms. */
export function worldMaterial(air: AirUniforms, steps: number, fades = false): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: vertex,
    fragmentShader: fragment,
    uniforms: air,
    defines: fades ? { STEPS: steps, FADES: 1 } : { STEPS: steps },
    vertexColors: true,
  });
}

const backdropVertex = /* glsl */ `
  varying vec3 vP;
  void main() {
    // the far wall of the air: a full-screen triangle placed at a depth the shafts can march to
    gl_Position = vec4(position.xy, 0.99999, 1.0);
    vec4 far = inverse(projectionMatrix * viewMatrix) * vec4(position.xy, 0.9, 1.0);
    vP = far.xyz / far.w;
  }`;

const backdropFragment = /* glsl */ `
  ${AIR}
  varying vec3 vP;
  void main() {
    vec3 ray = vP - cameraPosition;
    vec3 p = cameraPosition + ray * ((-46.0 - cameraPosition.z) / ray.z);
    vec3 col = haze(gl_FragCoord.xy / uView);
    float cloud = texture2D(uNoise, vec2(p.x * 0.011 - uTime * 0.004, p.y * 0.02)).g;
    col *= 0.86 + cloud * 0.3;
    gl_FragColor = finish((col + shafts(p)) * sunk(p), 1.0);
  }`;

/** The empty air behind everything, drawn last and only where nothing else is. */
export function backdrop(air: AirUniforms, steps: number): THREE.Mesh {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const m = new THREE.ShaderMaterial({
    vertexShader: backdropVertex,
    fragmentShader: backdropFragment,
    uniforms: air,
    defines: { STEPS: steps },
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(g, m);
  mesh.frustumCulled = false;
  mesh.renderOrder = 5;
  return mesh;
}
