import * as THREE from "three";
import { AIR, type AirUniforms } from "./air";

/** It is one drop: everything below is drawn as for a pool, and this much smaller. */
const SIZE = 0.08;

const vertex = /* glsl */ `
  varying vec2 vAt;
  void main() {
    vAt = position.xy / ${SIZE};
    gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0);
  }`;
const fragment = /* glsl */ `
  #define STEPS 1
  ${AIR}
  uniform float uSince, uHeat;
  varying vec2 vAt;
  void main() {
    vec2 p = vAt;
    float t = uSince;
    float r = length(p * vec2(0.8, 1.0));
    float slow = texture2D(uNoise, p * 0.13 + vec2(0.31, 0.0)).g;
    float fine = texture2D(uNoise, p * 0.42 - vec2(0.0, t * 0.012)).r;
    // it runs out over the floor, fast at first, in tongues
    float reach = 1.7 * (1.0 - exp(-t * 1.5)) * (0.55 + slow * 0.95);
    float in_ = smoothstep(reach, reach - 0.28, r + (fine - 0.5) * 0.35);
    // and into the cracks beyond them, thinner and thinner
    float crack = 1.0 - smoothstep(0.0, 0.05, abs(texture2D(uNoise, p * 0.21 + 0.37).r - 0.5));
    crack *= smoothstep(reach * 1.75, reach * 0.5, r) * smoothstep(0.1, 0.9, t);
    // the crust closes from the rim in: dark plates that float, light between them
    float flow = texture2D(uNoise, p * 0.34 + vec2(sin(t * 0.21) * 0.07, t * 0.022)).r;
    float seams = 1.0 - smoothstep(0.02, 0.13, abs(flow - 0.5));
    float young = exp(-t * 0.42) * 0.9 + 0.1;
    float core = smoothstep(0.75 * young + 0.16, 0.0, r + (fine - 0.5) * 0.3);
    float hot = in_ * max(core, seams * (0.45 + 0.55 * smoothstep(1.5, 0.2, r)) + 0.1) + crack * 0.55;
    hot *= uHeat * (0.92 + 0.08 * sin(t * 5.0 + slow * 20.0));
    vec3 glow = mix(vec3(0.35, 0.025, 0.004), vec3(1.0, 0.24, 0.025), smoothstep(0.05, 0.5, hot));
    glow = mix(glow, vec3(1.0, 0.78, 0.36), smoothstep(0.5, 1.05, hot));
    vec3 lit = pow(glow * min(hot * 1.5, 1.4), vec3(0.4545)) * step(0.004, hot);
    // cold, it stays there: a black scab on the floor
    float crust = in_ * 0.88;
    gl_FragColor = vec4(lit * min(1.0, hot * 4.0), max(crust, min(1.0, hot)));
  }`;

/** The spark once it is in the floor: a drop that melts into it, and is a crust on it when the light comes back. */
export class Molten {
  readonly mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  constructor(air: AirUniforms) {
    const m = new THREE.ShaderMaterial({
      vertexShader: vertex, fragmentShader: fragment, transparent: true, depthWrite: false,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      uniforms: { ...air, uSince: { value: 0 }, uHeat: { value: 0 } },
    });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(7 * SIZE, 6 * SIZE), m);
    this.mesh.rotation.x = -Math.PI / 2;
    this.mesh.renderOrder = 1;
    this.mesh.visible = false;
  }
  draw(x: number, y: number, z: number, since: number, heat: number) {
    this.mesh.visible = since >= 0;
    this.mesh.position.set(x, y + 0.014, z);
    this.mesh.material.uniforms.uSince.value = Math.max(0, since);
    this.mesh.material.uniforms.uHeat.value = heat;
  }
  dispose() {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}
