import * as THREE from "three";

/** Block letters, one unit tall, drawn by hand: the fallen type under the page. */
type Glyph = "g" | "u" | "f" | "i" | "o" | "a" | "{" | "/" | "t";

const T = 0.2; // stroke

const poly = (points: [number, number][]) => new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));

function ring(cx: number, cy: number, r: number, from = 0, to = Math.PI * 2): THREE.Shape {
  const s = new THREE.Shape();
  if (to - from >= Math.PI * 2) {
    s.absarc(cx, cy, r, 0, Math.PI * 2, false);
    const hole = new THREE.Path();
    hole.absarc(cx, cy, r - T, 0, Math.PI * 2, true);
    s.holes.push(hole);
    return s;
  }
  s.absarc(cx, cy, r, from, to, false);
  s.absarc(cx, cy, r - T, to, from, true);
  s.closePath();
  return s;
}

function dot(cx: number, cy: number, r: number): THREE.Shape {
  const s = new THREE.Shape();
  s.absarc(cx, cy, r, 0, Math.PI * 2, false);
  return s;
}

const bar = (x: number, y: number, w: number, h: number) => poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]]);

export function letter(g: Glyph): THREE.Shape[] {
  switch (g) {
    case "g":
      return [ring(0.38, 0.62, 0.38), bar(0.56, 0.2, T, 0.8), ring(0.38, 0.2, 0.38, Math.PI * 1.08, Math.PI * 2)];
    case "u":
      return [bar(0, 0.38, T, 0.62), ring(0.38, 0.38, 0.38, Math.PI, Math.PI * 2), bar(0.56, 0, T, 1)];
    case "f":
      return [bar(0.16, 0, T, 0.72), ring(0.46, 0.7, 0.3, Math.PI * 0.35, Math.PI), bar(0, 0.46, 0.6, 0.2)];
    case "i":
      return [bar(0, 0, T, 0.68), dot(0.1, 0.88, 0.15)];
    case "o":
      return [ring(0.45, 0.45, 0.45)];
    case "a":
      return [ring(0.4, 0.4, 0.4), bar(0.56, 0, T, 0.8)];
    case "t":
      return [bar(0.18, 0, T, 1), bar(0, 0.6, 0.6, 0.2)];
    case "/":
      return [poly([[0, 0], [T, 0], [T + 0.42, 1.1], [0.42, 1.1]])];
    case "{":
      return [poly([[0.5, 0], [0.5, 0.18], [0.38, 0.22], [0.38, 0.44], [0.24, 0.55], [0.38, 0.66], [0.38, 0.88], [0.5, 0.92], [0.5, 1.1], [0.3, 1.1], [0.15, 0.98], [0.15, 0.7], [0, 0.62], [0, 0.48], [0.15, 0.4], [0.15, 0.12], [0.3, 0]])];
  }
}
