"use client";
import { useFrame, useThree } from "@react-three/fiber";
import { useRef, type MutableRefObject } from "react";
import { count, meter, METER, note, type Doing } from "./meter";
import type { Throw } from "./throw";
import type { Layout } from "./ViewRig";

const SCROLLING_MS = 200;
const TOUCHED_MS = 2500;

function Probe({ th, layout }: { th: MutableRefObject<Throw>; layout: MutableRefObject<Layout> }) {
  const gl = useThree((s) => s.gl);
  const last = useRef(-Infinity);
  const size = useRef("");
  useFrame(() => {
    const now = performance.now();
    const m = meter.now;
    const doing: Doing =
      th.current.mode !== "home" ? "arremesso" : now - m.scrolledAt < SCROLLING_MS ? "rolando" : now - (layout.current.touchedAt ?? -Infinity) < TOUCHED_MS ? "tocado" : "parado";
    // a gap that crosses from one thing to another belongs to neither
    if (doing === m.doing) count(m.bobby[doing], now - last.current);
    m.doing = doing;
    last.current = now;
    const { width, height } = gl.domElement;
    const box = `${width}x${height}`;
    if (size.current && size.current !== box) note("canvas");
    size.current = box;
    m.canvas = `canvas ${box} · dpr ${gl.getPixelRatio()} · ${gl.info.render.triangles} triângulos`;
  });
  return null;
}

/** Counts Bobby's frames for the meter; nothing on the production site. */
export const MeterProbe = METER ? Probe : null;
