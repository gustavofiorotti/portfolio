"use client";
import { useCallback, useEffect, useRef, useState, type MutableRefObject } from "react";
import "./egg-ring.css";
import { EGG_GOAL, EGG_PAUSE_S } from "./feelings";
import { DESKTOP_PPU, PPU } from "./ppu";
import type { Layout } from "./ViewRig";

const DOWN = 1.16; // units from the point over his head (layout.headY) to his middle
const LEAVE_MS = 400;
const R = 47;
const ROUND = 2 * Math.PI * R;

/** It is a secret: whoever only plays with him never sees it. It starts empty this many clicks in a row on. */
export const RING_FROM = 12;
const filled = (n: number) => (n - RING_FROM + 1) / (EGG_GOAL - RING_FROM + 1);

type Ring = { n: number; leaving?: boolean };

/**
 * The clicks in a row so far. The first ones are only pokes; a pause and the ring goes away.
 * `clicking`: from the first click until the count is lost (and the ring is gone).
 */
export function useEggRing() {
  const [ring, setRing] = useState<Ring | null>(null);
  const [clicking, setClicking] = useState(false);
  const calm = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const count = useCallback((n: number) => {
    setRing((now) => (n >= RING_FROM ? { n: Math.min(n, EGG_GOAL) } : now && { ...now, leaving: true }));
    setClicking(true);
    clearTimeout(calm.current);
    calm.current = setTimeout(() => setClicking(false), EGG_PAUSE_S * 1000 + LEAVE_MS);
  }, []);
  useEffect(() => () => clearTimeout(calm.current), []);
  useEffect(() => {
    if (!ring) return;
    const over = ring.leaving || ring.n >= EGG_GOAL;
    const timer = setTimeout(() => setRing(over ? null : { ...ring, leaving: true }), over ? LEAVE_MS : EGG_PAUSE_S * 1000);
    return () => clearTimeout(timer);
  }, [ring]);
  return { ring, count, clicking };
}

/** Something is loading: a ring around him that fills with each click, apart from what he says. */
export function EggRing({ ring, layout }: { ring: Ring | null; layout: MutableRefObject<Layout> }) {
  const el = useRef<HTMLDivElement>(null);
  const active = ring !== null;
  useEffect(() => {
    if (!active) return;
    let raf = 0;
    const follow = () => {
      const { headX, headY } = layout.current;
      if (el.current) el.current.style.transform = `translate(${headX}px, ${headY + DOWN * PPU}px) scale(${PPU / DESKTOP_PPU})`;
      raf = requestAnimationFrame(follow);
    };
    follow();
    return () => cancelAnimationFrame(raf);
  }, [active, layout]);
  if (!ring) return null;
  const state = ring.leaving ? "leaving" : ring.n >= EGG_GOAL ? "full" : "filling";
  return (
    <div ref={el} className="egg-ring" data-state={state} aria-hidden="true">
      <svg viewBox="0 0 100 100">
        <circle cx="50" cy="50" r={R} />
        <circle cx="50" cy="50" r={R} className="is-filled" strokeDasharray={ROUND} strokeDashoffset={ROUND * (1 - (ring.leaving ? 0 : filled(ring.n)))} />
      </svg>
    </div>
  );
}
