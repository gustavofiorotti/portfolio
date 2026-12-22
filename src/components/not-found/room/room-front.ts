import type { WebGLRenderer } from "three";

type Point = { x: number; y: number };

/** How far (px) the lip's soft shadow reaches up what sits behind it, as a share of the pouf's width. */
const SHADE = 0.05;

/**
 * The front of the pouf, over Bobby. He is a picture on the page, above the room's canvas, so the pouf
 * could only ever be behind him. This small canvas goes above him and holds a copy of the room's own
 * pixels, cut out along the cushion's front, so he sits in it, in whatever light the room has.
 */
export function createFront({ W, H, ribs, shade }: { W: number; H: number; ribs: Point[][]; shade: string }) {
  const all = ribs.flat();
  const lip = ribs.map((rib) => rib[0]);
  const width = Math.max(...all.map((q) => q.x)) - Math.min(...all.map((q) => q.x));
  const reach = width * SHADE;
  const l = Math.max(0, Math.floor(Math.min(...all.map((q) => q.x)) - reach));
  const r = Math.min(W, Math.ceil(Math.max(...all.map((q) => q.x)) + reach));
  const t = Math.max(0, Math.floor(Math.min(...all.map((q) => q.y)) - reach * 2));
  const b = Math.min(H, Math.ceil(Math.max(...all.map((q) => q.y))));

  const canvas = document.createElement("canvas");
  canvas.className = "nf-front";
  // in shares of the page, as the room's canvas is stretched with it
  Object.assign(canvas.style, { left: `${(l / W) * 100}%`, top: `${(t / H) * 100}%`, width: `${((r - l) / W) * 100}%`, height: `${((b - t) / H) * 100}%` });

  let mask: HTMLCanvasElement | null = null;
  let shadow: HTMLCanvasElement | null = null;
  const layer = (k: number, paint: (c: CanvasRenderingContext2D) => void) => {
    const cv = document.createElement("canvas");
    cv.width = canvas.width;
    cv.height = canvas.height;
    const c = cv.getContext("2d");
    if (c) {
      c.scale(k, k);
      c.translate(-l, -t);
      paint(c);
    }
    return cv;
  };
  const line = (c: CanvasRenderingContext2D, points: Point[]) => points.forEach((q, i) => (i ? c.lineTo(q.x, q.y) : c.moveTo(q.x, q.y)));

  return {
    canvas,
    /** Copies the pouf's front from what was just drawn (in the same task: the room keeps no buffer). */
    copy(renderer: WebGLRenderer) {
      const from = renderer.domElement;
      const k = from.width / W;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      if (!mask || !shadow) {
        canvas.width = Math.round((r - l) * k);
        canvas.height = Math.round((b - t) * k);
        mask = layer(k, (c) => {
          // panel by panel: seen from the side the outline crosses itself, and one path left a hole there
          c.lineWidth = 1;
          for (let i = 1; i < ribs.length; i++) {
            c.beginPath();
            line(c, [...ribs[i - 1], ...[...ribs[i]].reverse()]);
            c.closePath();
            c.fill();
            // over the seam between two panels
            c.stroke();
          }
        });
        // the dark he leaves where he sinks in: strongest at the lip, gone at its ends
        shadow = layer(k, (c) => {
          const fade = c.createLinearGradient(lip[0].x, 0, lip[lip.length - 1].x, 0);
          for (const [at, a] of [[0.1, 0], [0.35, 1], [0.65, 1], [0.9, 0]]) fade.addColorStop(at, `color-mix(in srgb, ${shade} ${a * 100}%, transparent)`);
          c.strokeStyle = fade;
          for (let i = 6; i > 0; i--) {
            c.globalAlpha = 0.07;
            c.lineWidth = (reach * 2 * i) / 6;
            c.beginPath();
            line(c, lip.slice(5, -5));
            c.stroke();
          }
        });
      }
      ctx.globalCompositeOperation = "copy";
      ctx.drawImage(from, Math.round(l * k), Math.round(t * k), canvas.width, canvas.height, 0, 0, canvas.width, canvas.height);
      ctx.globalCompositeOperation = "destination-in";
      ctx.drawImage(mask, 0, 0);
      ctx.globalCompositeOperation = "destination-over";
      ctx.drawImage(shadow, 0, 0);
    },
  };
}
