"use client";

import { useCallback, useEffect, useRef, type RefObject } from "react";
import type { Room } from "./room/room-scene";

type Point = { x: number; y: number };

export type DarkRoom = {
  /** For the <canvas> of the dark, over the room and Bobby, under the text. */
  canvas: RefObject<HTMLCanvasElement | null>;
  /** Points the flashlight at a spot (client px); `jump` puts it there at once (the beam is off). */
  aim: (x: number, y: number, jump?: boolean) => void;
  /** The flashlight on (a button or a finger held down, or the switch's keyboard focus) or off. */
  setBeam: (on: boolean) => void;
  /** Lights off (true) or room lit (false); the dark eases towards it. */
  setDark: (dark: boolean) => void;
  /** The single dip of a room light catching. */
  dip: () => void;
};

type Options = {
  root: RefObject<HTMLElement | null>;
  /** The switch's lit band (its raised half's red line), the one thing that shows in the dark. */
  band: () => DOMRect | null;
  faceBox: RefObject<HTMLElement | null>;
  room: RefObject<Room | null>;
  reduce: boolean;
  phone: boolean;
  /** Called when the flashlight starts or stops shining on Bobby's face. */
  onFace: (onFace: boolean) => void;
};

/** A #rrggbb color token as "r g b", for rgb(… / alpha) strings on the canvas. */
function tokenRgb(name: string): string {
  const hex = getComputedStyle(document.documentElement).getPropertyValue(name).trim().replace("#", "");
  if (!/^[0-9a-f]{6}$/i.test(hex)) return "7 6 6";
  return [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(" ");
}

/**
 * The dark over Bobby's room, drawn on a canvas the size of the page: an opaque veil. The flashlight
 * (only while it is on) cuts a soft hole in it; the switch's LED is the only thing of the room that
 * shows. The text sits above the veil. Each frame it also tells the 3D room (if it is up) how lit it
 * is and where the beam points.
 */
export function useDarkRoom({ root, band, faceBox, room, reduce, phone, onFace }: Options): DarkRoom {
  const canvas = useRef<HTMLCanvasElement>(null);
  const target = useRef<Point | null>(null);
  const light = useRef<Point>({ x: 0, y: 0 });
  const beamOn = useRef(false);
  const darkTarget = useRef(1);
  const dark = useRef(1);
  const ref = useRef({ band, onFace });
  useEffect(() => {
    ref.current = { band, onFace };
  });

  useEffect(() => {
    const cv = canvas.current;
    const ctx = cv?.getContext("2d");
    const page = root.current;
    if (!cv || !ctx || !page) return;
    const VEIL = tokenRgb("--room-dark");
    const LED = tokenRgb("--sw-band");
    const LED_HOT = tokenRgb("--led-hot");
    let w = 0;
    let h = 0;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = page.clientWidth;
      h = page.clientHeight;
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const watch = typeof ResizeObserver === "function" ? new ResizeObserver(resize) : null;
    watch?.observe(page);
    light.current = { x: w * 0.7, y: h * 0.7 };
    let beam = 0;
    let wasOnFace = false;
    let raf = 0;
    const local = (r: DOMRect) => {
      const p = page.getBoundingClientRect();
      return { x: r.left - p.left + r.width / 2, y: r.top - p.top + r.height / 2, w: r.width, l: r.left - p.left };
    };

    const frame = () => {
      const L = light.current;
      const radius = phone ? 130 : 200;
      const goal = target.current;
      if (goal) {
        const e = reduce ? 1 : 0.35;
        L.x += (goal.x - L.x) * e;
        L.y += (goal.y - L.y) * e;
      }
      const want = beamOn.current ? 1 : 0;
      beam += (want - beam) * (reduce ? 1 : 0.3);
      if (Math.abs(beam - want) < 0.01) beam = want;
      dark.current += (darkTarget.current - dark.current) * (reduce ? 1 : 0.22);
      const d = dark.current;

      const r = room.current;
      if (r) {
        r.setLit(1 - d);
        r.setBeam(beam);
        r.aim(L.x, L.y);
        r.render();
      }

      const faceEl = faceBox.current;
      const face = faceEl ? local(faceEl.getBoundingClientRect()) : null;
      const onFaceNow = !!face && d > 0.5 && beam > 0.5 && Math.hypot(L.x - face.x, L.y - face.y) < radius * 0.6;
      if (onFaceNow !== wasOnFace) {
        wasOnFace = onFaceNow;
        ref.current.onFace(onFaceNow);
      }

      ctx.clearRect(0, 0, w, h);
      if (d >= 0.01) {
        ctx.globalCompositeOperation = "source-over";
        ctx.fillStyle = `rgb(${VEIL} / ${d})`;
        ctx.fillRect(0, 0, w, h);
        if (beam > 0.01) {
          ctx.globalCompositeOperation = "destination-out";
          const g = ctx.createRadialGradient(L.x, L.y, radius * 0.15, L.x, L.y, radius);
          g.addColorStop(0, `rgb(0 0 0 / ${0.97 * d * beam})`);
          g.addColorStop(0.6, `rgb(0 0 0 / ${0.7 * d * beam})`);
          g.addColorStop(1, "rgb(0 0 0 / 0)");
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, w, h);
        }
        ctx.globalCompositeOperation = "source-over";
        // the switch's LED, over the veil where its lit band is, with its red glow
        const rect = ref.current.band();
        if (rect && rect.width > 0) {
          const b = local(rect);
          const glow = ctx.createRadialGradient(b.x, b.y, 1, b.x, b.y, 34);
          glow.addColorStop(0, `rgb(${LED} / ${0.45 * d})`);
          glow.addColorStop(1, `rgb(${LED} / 0)`);
          ctx.fillStyle = glow;
          ctx.fillRect(b.x - 36, b.y - 36, 72, 72);
          ctx.fillStyle = `rgb(${LED_HOT} / ${d})`;
          ctx.beginPath();
          ctx.roundRect(b.l, b.y - 1.2, b.w, 2.4, 1.2);
          ctx.fill();
        }
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      watch?.disconnect();
    };
  }, [root, faceBox, room, reduce, phone]);

  const aim = (x: number, y: number, jump = false) => {
    const p = root.current?.getBoundingClientRect();
    const at = { x: x - (p?.left ?? 0), y: y - (p?.top ?? 0) };
    target.current = at;
    if (jump) light.current = { ...at };
  };
  const setBeam = useCallback((on: boolean) => {
    beamOn.current = on;
  }, []);
  const setDark = useCallback((value: boolean) => {
    darkTarget.current = value ? 1 : 0;
  }, []);
  const dip = useCallback(() => {
    dark.current = 0.55;
  }, []);

  return { canvas, aim, setBeam, setDark, dip };
}
