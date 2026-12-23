import { GUFI } from "../core/tuning";
import type { CreateRenderer, Rect } from "../core/types";

/** Plain blocks, only to play the engine while src/game/render is not merged yet. To be deleted then. */
export const createSketchRenderer: CreateRenderer = (canvas, level) => {
  const ctx = canvas.getContext("2d")!;
  let scale = 1;
  return {
    resize(width, height, dpr) {
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      scale = canvas.height / 9;
    },
    draw(prev, next, alpha) {
      const mix = (a: number, b: number) => a + (b - a) * alpha;
      const cut = prev.respawns !== next.respawns;
      const gx = cut ? next.gufi.x : mix(prev.gufi.x, next.gufi.x);
      const gy = cut ? next.gufi.y : mix(prev.gufi.y, next.gufi.y);
      const left = gx - canvas.width / scale / 2;
      const box = (r: Rect, color: string) => {
        ctx.fillStyle = color;
        ctx.fillRect((r.x - left) * scale, canvas.height - (r.y + r.h + 2.5) * scale, r.w * scale, r.h * scale);
      };
      ctx.fillStyle = "#26262b";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      level.solids.forEach((s) => box(s, "#131211"));
      level.hazards.forEach((h, i) => h.kind === "sparks" && box(h, next.hazards[i].active ? "#ffc83d" : "#3a3a40"));
      level.boxes.forEach((b, i) => box({ ...b, ...next.boxes[i] }, "#5d5d66"));
      level.tokens.forEach((t, i) => next.tokens[i].taken || box({ x: t.x - 0.15, y: t.y - 0.15, w: 0.3, h: 0.3 }, "#fafaf9"));
      box({ x: level.bobby.x - 0.5, y: level.bobby.y, w: 1, h: 1 }, "#d97757");
      box({ x: gx - GUFI.w / 2, y: gy, ...GUFI }, next.gufi.dead ? "#7a0e0a" : "#c41e1a");
      ctx.fillStyle = `rgb(19 18 17 / ${(1 - next.light) * 0.92})`;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    },
    locate(view) {
      const px = canvas.clientHeight / 9;
      return { x: canvas.clientWidth / 2, y: canvas.clientHeight - (view.gufi.y + GUFI.h / 2 + 2.5) * px, size: GUFI.h * px };
    },
    dispose() {},
  };
};
