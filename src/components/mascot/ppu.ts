// Kept free of three.js so the page bundle (MascotStage, useDepth) can use it without pulling it in.
const CAM_Z = 4.6;
const FOV_DEG = 36;

/** Pixels per world unit: the same scale the 200×150 stage canvas had (150 px for 2.99 units). */
export const PPU = 150 / (2 * CAM_Z * Math.tan((FOV_DEG / 2) * (Math.PI / 180)));
