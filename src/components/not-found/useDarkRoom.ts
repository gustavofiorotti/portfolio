"use client";

import { useCallback, useEffect, useRef, type RefObject } from "react";

type Point = { x: number; y: number };

export type DarkRoom = {
  /** For the full-screen <canvas>. */
  canvas: RefObject<HTMLCanvasElement | null>;
  /** Points the flashlight at a spot (client px). */
  aim: (x: number, y: number) => void;
  /** Lights off (true) or room lit (false); the overlay eases towards it. */
  setDark: (dark: boolean) => void;
  /** The single dip of a room light catching. */
  dip: () => void;
  /** One digit's LED level (0…1), for the light it spills around. */
  setLed: (digit: number, level: number) => void;
};

type Options = {
  ledBox: RefObject<HTMLElement | null>;
  switchBox: RefObject<HTMLElement | null>;
  faceBox: RefObject<HTMLElement | null>;
  reduce: boolean;
  /** Called when the flashlight starts or stops shining on Bobby's face. */
  onFace: (onFace: boolean) => void;
};

/** A #rrggbb color token as "r g b", for rgb(… / alpha) strings on the canvas. */
function tokenRgb(name: string): string {
  const hex = getComputedStyle(document.documentElement).getPropertyValue(name).trim().replace("#", "");
  if (!/^[0-9a-f]{6}$/i.test(hex)) return "0 0 0";
  return [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(" ");
}

/**
 * The dark room drawn on a full-screen canvas: a near-opaque overlay with a hole where the
 * flashlight points, a faint lift around the LED sign that follows its level, and a red hint on
 * the switch. Everything the visitor reads sits above the canvas; Bobby and the switch sit under it.
 */
export function useDarkRoom({ ledBox, switchBox, faceBox, reduce, onFace }: Options): DarkRoom {
  const canvas = useRef<HTMLCanvasElement>(null);
  const target = useRef<Point | null>(null);
  const darkTarget = useRef(1);
  const dark = useRef(1);
  const led = useRef([1, 1, 1]);
  const onFaceRef = useRef(onFace);
  useEffect(() => {
    onFaceRef.current = onFace;
  }, [onFace]);

  useEffect(() => {
    const cv = canvas.current;
    const ctx = cv?.getContext("2d");
    if (!cv || !ctx) return;
    // the dark (a hair under the page background), the LED's warm light, the switch's red band
    const OVERLAY = tokenRgb("--room-dark");
    const LED_SPILL = tokenRgb("--led-glow");
    const SWITCH_GLOW = tokenRgb("--accent");
    let w = 0;
    let h = 0;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const light: Point = { x: w * 0.68, y: h * 0.62 };
    let wasOnFace = false;
    let raf = 0;
    const center = (el: HTMLElement | null) => {
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2, r };
    };

    const frame = (now: number) => {
      const t = now / 1000;
      const radius = w < 768 ? 120 : 180;
      // until the visitor moves, the beam sweeps slowly over the corner where Bobby hides
      const goal = target.current ?? (reduce ? light : { x: w * 0.7 + Math.sin(t * 0.5) * w * 0.14, y: h * 0.64 + Math.sin(t * 0.37) * h * 0.1 });
      const ease = reduce ? 1 : 0.18;
      light.x += (goal.x - light.x) * ease;
      light.y += (goal.y - light.y) * ease;
      dark.current += (darkTarget.current - dark.current) * (reduce ? 1 : 0.22);

      const face = center(faceBox.current);
      const onFaceNow = !!face && dark.current > 0.5 && Math.hypot(light.x - face.x, light.y - face.y) < radius * 0.6;
      if (onFaceNow !== wasOnFace) {
        wasOnFace = onFaceNow;
        onFaceRef.current(onFaceNow);
      }

      ctx.clearRect(0, 0, w, h);
      const d = dark.current;
      if (d > 0.01) {
        ctx.globalCompositeOperation = "source-over";
        ctx.fillStyle = `rgb(${OVERLAY} / ${0.965 * d})`;
        ctx.fillRect(0, 0, w, h);
        ctx.globalCompositeOperation = "destination-out";
        const beam = ctx.createRadialGradient(light.x, light.y, radius * 0.15, light.x, light.y, radius);
        beam.addColorStop(0, `rgb(0 0 0 / ${0.97 * d})`);
        beam.addColorStop(0.6, `rgb(0 0 0 / ${0.75 * d})`);
        beam.addColorStop(1, "rgb(0 0 0 / 0)");
        ctx.fillStyle = beam;
        ctx.fillRect(0, 0, w, h);
        // each digit lights its surroundings a little, more or less as it flickers
        const digits = ledBox.current?.querySelectorAll<HTMLElement>("[data-digit]") ?? [];
        digits.forEach((el, i) => {
          const g = center(el);
          const level = led.current[i] ?? 1;
          if (!g || level <= 0) return;
          const reach = g.r.height * 0.95;
          ctx.globalCompositeOperation = "destination-out";
          const lift = ctx.createRadialGradient(g.x, g.y, reach * 0.1, g.x, g.y, reach);
          lift.addColorStop(0, `rgb(0 0 0 / ${0.14 * level * d})`);
          lift.addColorStop(1, "rgb(0 0 0 / 0)");
          ctx.fillStyle = lift;
          ctx.fillRect(0, 0, w, h);
          ctx.globalCompositeOperation = "source-over";
          const tint = ctx.createRadialGradient(g.x, g.y, reach * 0.1, g.x, g.y, reach);
          tint.addColorStop(0, `rgb(${LED_SPILL} / ${0.03 * level * d})`);
          tint.addColorStop(1, `rgb(${LED_SPILL} / 0)`);
          ctx.fillStyle = tint;
          ctx.fillRect(0, 0, w, h);
        });
        ctx.globalCompositeOperation = "source-over";
        const sw = center(switchBox.current);
        if (sw) {
          const glow = ctx.createRadialGradient(sw.x, sw.y, 2, sw.x, sw.y, 46);
          glow.addColorStop(0, `rgb(${SWITCH_GLOW} / ${0.35 * d})`);
          glow.addColorStop(1, `rgb(${SWITCH_GLOW} / 0)`);
          ctx.fillStyle = glow;
          ctx.fillRect(sw.x - 50, sw.y - 50, 100, 100);
        }
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, [ledBox, switchBox, faceBox, reduce]);

  const aim = useCallback((x: number, y: number) => {
    target.current = { x, y };
  }, []);
  const setDark = useCallback((value: boolean) => {
    darkTarget.current = value ? 1 : 0;
  }, []);
  const dip = useCallback(() => {
    dark.current = 0.55;
  }, []);
  const setLed = useCallback((digit: number, level: number) => {
    led.current[digit] = level;
  }, []);

  return { canvas, aim, setDark, dip, setLed };
}
