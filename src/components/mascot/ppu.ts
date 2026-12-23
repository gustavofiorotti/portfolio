// Bobby's screen scale, shared by ViewRig and DepthShade; plain math, no three.js import.
const CAM_Z = 4.6;
const FOV_DEG = 36;

/** Pixels per world unit: the same scale the 200×150 stage canvas had (150 px for 2.99 units). */
export const DESKTOP_PPU = 150 / (2 * CAM_Z * Math.tan((FOV_DEG / 2) * (Math.PI / 180)));

/** The scale in use: the desktop's, or a smaller one on phones (phone.ts). Read it when needed,
 * never keep a copy: importers see the current value. */
export let PPU = DESKTOP_PPU;
export function setPPU(ppu: number) {
  PPU = ppu;
}
