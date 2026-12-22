"use client";

import { useEffect, useRef, type RefObject } from "react";
import type { Box } from "./room-layout";
import type { Room } from "./room-scene";
import type { BagLabel } from "./room-things";

const PICTURES = ["/not-found/pic-friends.webp", "/not-found/pic-ride.webp"] as const;
/** Below this width the page takes its phone layout (not-found.css), and so does the room. */
export const PHONE_MAX = 767;
/** A height change up to this (px) keeps the room as it is: a phone's address bar showing or hiding. */
export const RESIZE_SLACK = 120;

type Options = {
  root: RefObject<HTMLElement | null>;
  /** Where the room's <canvas> goes (behind everything). */
  host: RefObject<HTMLElement | null>;
  /** Where the front of the pouf goes (over Bobby). */
  frontHost: RefObject<HTMLElement | null>;
  /** The text block and Bobby's box, in root px. */
  measure: () => { text: Box; bobby: Box } | null;
  label: BagLabel;
  /** Called each time a room is up (first time and after a rebuild). */
  onMount?: () => void;
};

/** Whether this browser can draw WebGL at all (switched off, blocklisted GPU): a throwaway context, released at once. */
function canWebGL(): boolean {
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    return !!gl;
  } catch {
    return false;
  }
}

/** Saving data (the browser asks it): the room is decoration, so it stays out. */
function savingData() {
  return !!(navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
}

/**
 * Bobby's room in 3D, loaded after the page is up: three.js and the scene come in their own chunk,
 * once the first paint is done and the fonts are in (the bag's label is painted with them), so the
 * text and the button never wait for it. Without WebGL (or with data saving on) it never loads and
 * the page keeps its plain room (not-found.css). A resize builds the room again for the new layout.
 */
export function useRoom({ root, host, frontHost, measure, label, onMount }: Options): RefObject<Room | null> {
  const room = useRef<Room | null>(null);
  const latest = useRef({ measure, label, onMount });
  useEffect(() => {
    latest.current = { measure, label, onMount };
  });

  useEffect(() => {
    if (!canWebGL() || savingData()) return;
    const over = frontHost.current;
    let gone = false;
    let timer = 0;
    // each build's number: a build that an older one overtook (a resize while it loaded) is dropped
    let builds = 0;
    let built: { W: number; H: number } | null = null;
    let canvas: HTMLCanvasElement | null = null;

    const build = async () => {
      const id = ++builds;
      const page = root.current;
      const into = host.current;
      if (!page || !into || gone || !latest.current.measure()) return;
      const [{ mountRoom }, { readPalette }] = await Promise.all([import("./room-scene"), import("./room-palette")]);
      const css = getComputedStyle(page);
      const fonts = { display: css.getPropertyValue("--font-display"), sans: css.getPropertyValue("--font-sans"), mono: css.getPropertyValue("--font-mono") };
      await document.fonts?.load(`800 40px ${fonts.display}`).catch(() => {});
      const boxes = latest.current.measure();
      if (gone || id !== builds || !boxes) return;
      const next = document.createElement("canvas");
      next.className = "nf-gl";
      const W = page.clientWidth;
      const H = page.clientHeight;
      // set before the room is made (it takes a few frames), so a resize meanwhile builds it again
      const before = built;
      built = { W, H };
      try {
        const made = await mountRoom(next, { W, H, phone: W <= PHONE_MAX, ...boxes, palette: readPalette(), label: latest.current.label, fonts, pictures: PICTURES });
        // overtaken, or the page left, while it was being made
        if (gone || id !== builds) return made.dispose();
        room.current?.dispose();
        canvas?.remove();
        into.append(next);
        frontHost.current?.replaceChildren(made.front);
        canvas = next;
        room.current = made;
        page.dataset.room = "on";
        latest.current.onMount?.();
      } catch {
        // no WebGL after all (mountRoom freed its context): the plain room stays
        if (id === builds) built = before;
      }
    };

    // a new layout needs a new room; a phone's address bar showing or hiding (the height moving a
    // little) does not
    const onResize = () => {
      const page = root.current;
      if (!page || !built) return;
      if (page.clientWidth === built.W && Math.abs(page.clientHeight - built.H) <= RESIZE_SLACK) return;
      clearTimeout(timer);
      timer = window.setTimeout(build, 250);
    };
    // after the first paint, when the browser is idle
    const idle = window.requestIdleCallback ?? ((fn: () => void) => window.setTimeout(fn, 200));
    const cancelIdle = window.cancelIdleCallback ?? clearTimeout;
    const first = idle(() => void build(), { timeout: 1500 });
    window.addEventListener("resize", onResize);
    return () => {
      gone = true;
      cancelIdle(first);
      clearTimeout(timer);
      window.removeEventListener("resize", onResize);
      room.current?.dispose();
      room.current = null;
      canvas?.remove();
      over?.replaceChildren();
    };
  }, [root, host, frontHost]);

  return room;
}
