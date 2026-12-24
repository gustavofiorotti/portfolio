import * as THREE from "three";

/**
 * How finely round things are cut. `full`: as drawn. On phones, `near` and `far` give a curve only
 * the sides its size asks for: past a fraction of a point off the true curve nobody can tell.
 */
export type Detail = "full" | "near" | "far";

/** How far a flat side may stray from the curve, in meters. */
const OFF = { near: 0.018, far: 0.035 };

/** From this radius on a curve keeps every side it was drawn with: its outline is long, and the eye finds the corners. */
const BIG = 0.45;

/** Sides for a curve of radius `r`, never more than what was asked for. */
export function sidesFor(r: number, asked: number, detail: Detail, least = 6): number {
  if (detail === "full" || r >= BIG) return asked;
  const off = OFF[detail];
  const need = r <= off * 2 ? least : Math.ceil(Math.PI / Math.acos(1 - off / r));
  return Math.min(asked, Math.max(least, need));
}

/** The same shape cut again with the sides it needs. Only for shapes straight from their constructor. */
export function recut(g: THREE.BufferGeometry, scale: number, detail: Detail): THREE.BufferGeometry {
  if (detail === "full" || g.userData.keep) return g;
  let out: THREE.BufferGeometry | null = null;
  if (g instanceof THREE.TorusGeometry) {
    const { radius, tube, radialSegments, tubularSegments, arc } = g.parameters;
    const turn = arc / (Math.PI * 2);
    const round = sidesFor((radius + tube) * scale, Math.ceil(tubularSegments / turn), detail);
    out = new THREE.TorusGeometry(radius, tube, sidesFor(tube * scale, radialSegments, detail, 4), Math.max(2, Math.ceil(round * turn)), arc);
  } else if (g instanceof THREE.SphereGeometry) {
    const { radius, widthSegments, heightSegments } = g.parameters;
    const round = sidesFor(radius * scale, widthSegments, detail);
    out = new THREE.SphereGeometry(radius, round, Math.min(heightSegments, Math.max(4, Math.ceil(round * 0.7))));
  } else if (g instanceof THREE.CircleGeometry) {
    out = new THREE.CircleGeometry(g.parameters.radius, sidesFor(g.parameters.radius * scale, g.parameters.segments, detail, 8));
  } else if (g instanceof THREE.CylinderGeometry) {
    const { radiusTop, radiusBottom, height, radialSegments } = g.parameters;
    out = new THREE.CylinderGeometry(radiusTop, radiusBottom, height, sidesFor(Math.max(radiusTop, radiusBottom) * scale, radialSegments, detail));
  }
  if (!out) return g;
  g.dispose();
  return out;
}
