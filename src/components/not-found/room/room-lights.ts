import { AmbientLight, DirectionalLight, HemisphereLight, SpotLight, type Scene, type Vector3 } from "three";
import type { Palette } from "./room-palette";

/** The room's lights. `lampAt`: the pendant lamp; `eye`: the viewer, who holds the flashlight. */
export function createLights(scene: Scene, p: Palette, lampAt: Vector3, eye: Vector3) {
  // lit: the whole room, evenly (sky + a soft front light casting the shadows) and the lamp's warm
  // pool. Dark: nothing but the flashlight, from the viewer's eye, with no fall-off
  const hemi = new HemisphereLight(p.daylight, p.groundLight, 0);
  const fill = new AmbientLight(p.daylight, 0);
  const sun = new DirectionalLight(p.sun, 0);
  sun.position.set(-1.5, 9, 5);
  sun.target.position.set(0, 0, -1.5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.radius = 14;
  sun.shadow.blurSamples = 16;
  sun.shadow.bias = -0.0005;
  sun.shadow.intensity = 0.45;
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 7, bottom: -4, near: 1, far: 24 });
  sun.shadow.camera.updateProjectionMatrix();
  const spot = new SpotLight(p.lamp, 0, 0, 1.0, 1, 1.4);
  spot.position.copy(lampAt);
  spot.target.position.set(lampAt.x, 0, lampAt.z + 1.5);
  const torch = new SpotLight(p.torch, 0, 0, 0.26, 0.5, 0);
  torch.position.copy(eye);
  scene.add(hemi, fill, sun, sun.target, spot, spot.target, torch, torch.target);
  return {
    torch,
    /** `lit`: the room light; `glow`: the flashlight in the dark; `bulb`: the lamp's bulb alone (0 … 1). */
    set(lit: number, glow: number, bulb: number) {
      // with the flashlight on in the dark, a soft light everywhere too: the veil lets only the beam's
      // circle through, and nothing in it (the grazing far floor) is left black. The same for the bulb's
      // halo, dimmer: it lights a little around it
      hemi.intensity = lit * 0.85 + Math.max(glow * 0.45, bulb * 0.3);
      fill.intensity = lit * 0.3 + Math.max(glow * 0.3, bulb * 0.2);
      sun.intensity = lit * 0.9;
      spot.intensity = Math.max(lit, bulb * 0.6) * 8;
      torch.intensity = glow * 2.6;
    },
    dispose() {
      for (const light of [hemi, fill, sun, spot, torch]) light.dispose();
    },
  };
}
