// Bobby's screen scale, shared by ViewRig and DepthShade; plain math, no three.js import.
const CAM_Z = 4.6;
const FOV_DEG = 36;

/** Pixels per world unit: the same scale the 200×150 stage canvas had (150 px for 2.99 units). */
export const PPU = 150 / (2 * CAM_Z * Math.tan((FOV_DEG / 2) * (Math.PI / 180)));
