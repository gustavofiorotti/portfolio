"use client";

import { useCallback, useEffect, useRef, type RefObject } from "react";
import { CATCH_MS, FADE_MS, REST_MS, catchAt, drawBulb, openHalo } from "./light-catch";
import { tokenRgb } from "./scene-utils";
import type { Room } from "./room/room-scene";

type Point = { x: number; y: number };

export type DarkRoom = {
  /** For the <canvas> of the dark, over the room and Bobby, under the text. */
  canvas: RefObject<HTMLCanvasElement | null>;
  /** Points the flashlight at a spot (client px); `jump` puts it there at once (the beam is off). */
  aim: (x: number, y: number, jump?: boolean) => void;
  /** The flashlight on (a button or a finger held down, or the switch's keyboard focus) or off. */
  setBeam: (on: boolean) => void;
  /** Lights off: the dark eases in (and stops a light still catching where it is). */
  setDark: (dark: boolean) => void;
  /**
   * The room light on (light-catch.ts): the bulb catches, then the whole room lights up at once.
   * Returns how long (ms) the room itself stays dark meanwhile.
   */
  lightUp: () => number;
  /** Runs the loop again for a moment (the 3D room just came in, or was built again). */
  wake: () => void;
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
  // the room light catching: when it was switched on (performance.now)
  const catching = useRef<number | null>(null);
  // the last time it was switched on, and whether the bulb flickers before the room this time
  const lastOn = useRef(-Infinity);
  const flickers = useRef(false);
  const wakeRef = useRef<() => void>(() => {});
  const ref = useRef({ band, onFace });
  useEffect(() => {
    ref.current = { band, onFace };
  });

  useEffect(() => {
    const cv = canvas.current;
    const ctx = cv?.getContext("2d");
    const page = root.current;
    if (!cv || !page) return;
    // no 2D canvas: no dark to cut the light into, so the plain page shows
    if (!ctx) {
      cv.dataset.drawn = "";
      return;
    }
    const VEIL = tokenRgb("--room-dark");
    const LED = tokenRgb("--sw-band");
    const LED_HOT = tokenRgb("--led-hot");
    const BULB = { bulb: tokenRgb("--room-bulb-lit"), haze: tokenRgb("--room-yellow") };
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
    light.current = { x: w * 0.7, y: h * 0.7 };
    let beam = 0;
    let wasOnFace = false;
    let raf = 0;
    let awakeUntil = 0;
    let drawn = "";
    let aimed = "";
    const local = (r: DOMRect) => {
      const p = page.getBoundingClientRect();
      return { x: r.left - p.left + r.width / 2, y: r.top - p.top + r.height / 2, w: r.width, l: r.left - p.left };
    };

    // the loop runs only while something moves (the beam, the dark, the light following the pointer)
    // and a moment after (the switch's rocker settling); at rest nothing runs
    const frame = (now: number) => {
      raf = 0;
      const L = light.current;
      const radius = phone ? 130 : 200;
      const goal = target.current;
      if (goal) {
        const e = reduce ? 1 : 0.35;
        L.x += (goal.x - L.x) * e;
        L.y += (goal.y - L.y) * e;
        if (Math.hypot(goal.x - L.x, goal.y - L.y) < 0.5) Object.assign(L, goal);
      }
      const want = beamOn.current ? 1 : 0;
      beam += (want - beam) * (reduce ? 1 : 0.3);
      if (Math.abs(beam - want) < 0.01) beam = want;
      const r = room.current;
      // the light catching: the bulb comes on alone, flickers, takes, then the dark fades out evenly, everywhere at once
      let bulb = 0;
      const lamp = catching.current !== null && r && flickers.current ? r.lamp() : null;
      if (catching.current !== null && darkTarget.current === 0 && !reduce) {
        const c = catchAt(now - catching.current, !!lamp?.shown);
        // without the flicker it goes on from however dark it is now, never back to the dark first
        dark.current = lamp?.shown ? c.dark : Math.min(dark.current, c.dark);
        bulb = c.bulb;
        if (c.done) catching.current = null;
      } else {
        catching.current = null;
        dark.current += (darkTarget.current - dark.current) * (reduce ? 1 : 0.22);
        if (Math.abs(dark.current - darkTarget.current) < 0.002) dark.current = darkTarget.current;
      }
      const d = dark.current;
      const moving = catching.current !== null || beam !== want || d !== darkTarget.current || (!!goal && (L.x !== goal.x || L.y !== goal.y));

      if (r) {
        r.setLit(1 - d);
        r.setBeam(beam);
        r.setBulb(bulb);
        // the beam's spot in the room, only while it is on and has moved
        const spot = beam > 0 ? `${Math.round(L.x)},${Math.round(L.y)}` : aimed;
        if (spot !== aimed) {
          aimed = spot;
          r.aim(L.x, L.y);
        }
        r.render();
      }

      const faceEl = beam > 0.5 && d > 0.5 ? faceBox.current : null;
      const face = faceEl ? local(faceEl.getBoundingClientRect()) : null;
      const onFaceNow = !!face && Math.hypot(L.x - face.x, L.y - face.y) < radius * 0.6;
      if (onFaceNow !== wasOnFace) {
        wasOnFace = onFaceNow;
        ref.current.onFace(onFaceNow);
      }

      const rect = d >= 0.01 ? ref.current.band() : null;
      const b = rect && rect.width > 0 ? local(rect) : null;
      const key = [w, h, d, bulb, beam, beam > 0 ? `${L.x},${L.y}` : "", b ? `${b.l},${b.y},${b.w}` : ""].join("|");
      if (key !== drawn) {
        drawn = key;
        // from here the veil is drawn: the plain dark that stood for it since the first paint goes
        cv.dataset.drawn = "";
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
          if (bulb > 0 && lamp?.shown) {
            openHalo(ctx, lamp, bulb, d);
            drawBulb(ctx, lamp, bulb, BULB);
          }
          // the switch's LED, over the veil where its lit band is, with its red glow
          if (b) {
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
      }
      if (moving || now < awakeUntil) raf = requestAnimationFrame(frame);
    };
    const wake = () => {
      awakeUntil = performance.now() + 600;
      if (!raf) raf = requestAnimationFrame(frame);
    };
    wakeRef.current = wake;
    // sizing the canvas empties it, so the veil is drawn again in the same frame: left to the next one,
    // Bobby and his switch showed for a moment, as the page opened (the observer's first call) or resized
    const drawNow = () => {
      awakeUntil = performance.now() + 600;
      cancelAnimationFrame(raf);
      frame(performance.now());
    };
    const onResize = () => {
      resize();
      drawn = "";
      drawNow();
    };
    const watch = typeof ResizeObserver === "function" ? new ResizeObserver(onResize) : null;
    watch?.observe(page);
    drawNow();
    return () => {
      cancelAnimationFrame(raf);
      raf = 0;
      watch?.disconnect();
      wakeRef.current = () => {};
    };
  }, [root, faceBox, room, reduce, phone]);

  const aim = (x: number, y: number, jump = false) => {
    const p = root.current?.getBoundingClientRect();
    const at = { x: x - (p?.left ?? 0), y: y - (p?.top ?? 0) };
    target.current = at;
    if (jump) light.current = { ...at };
    wakeRef.current();
  };
  const setBeam = useCallback((on: boolean) => {
    beamOn.current = on;
    wakeRef.current();
  }, []);
  const setDark = useCallback((value: boolean) => {
    darkTarget.current = value ? 1 : 0;
    wakeRef.current();
  }, []);
  const lightUp = () => {
    darkTarget.current = 0;
    const now = performance.now();
    // on and off again quickly: no flicker, or it would flash more than three times in a second
    flickers.current = !reduce && now - lastOn.current >= REST_MS && !!room.current?.lamp().shown;
    lastOn.current = now;
    catching.current = now;
    // the text (and the page behind it, <html>) turns to ink with the room, once the bulb has caught
    // (only when there is a lamp to catch)
    const wait = flickers.current ? CATCH_MS : 0;
    document.documentElement.style.setProperty("--ink-on", `${FADE_MS}ms ease-out ${wait}ms`);
    wakeRef.current();
    return wait;
  };

  const wake = useCallback(() => wakeRef.current(), []);

  return { canvas, aim, setBeam, setDark, lightUp, wake };
}
