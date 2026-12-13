"use client";
import { useEffect, useRef, type MutableRefObject, type RefObject } from "react";
import { bodyBox, depthMask, frontBlocks, type Box } from "./depth";
import { PPU } from "./ppu";
import type { Layout } from "./ViewRig";

/** Page blocks he can pass behind: opaque cards and panels (ProjectCard, GitHub, About). */
const BLOCKS = "[data-bobby-block]";

function setMask(el: HTMLElement | null, mask: string) {
  if (!el) return;
  el.style.setProperty("mask-image", mask);
  el.style.setProperty("-webkit-mask-image", mask);
}

function readBlocks(): Map<Element, Box> {
  const blocks = new Map<Element, Box>();
  document.querySelectorAll<HTMLElement>(BLOCKS).forEach((el) => {
    const b = el.getBoundingClientRect();
    if (b.bottom < 0 || b.top > window.innerHeight) return;
    const radius = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0;
    blocks.set(el, { left: b.left, top: b.top, right: b.right, bottom: b.bottom, radius });
  });
  return blocks;
}

/**
 * While Bobby runs home he passes behind the page's blocks (depth.ts): the canvas stays on top and
 * a mask leaves only a ghost of him over each block he is behind, so the cards keep their look.
 * Returns the scene's onBehind callback.
 */
export function useDepth(canvas: RefObject<HTMLElement | null>, layout: MutableRefObject<Layout>) {
  const raf = useRef(0);
  // the stage going away stops the loop (the masked canvas goes with it)
  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  return (behind: boolean) => {
    const html = document.documentElement;
    cancelAnimationFrame(raf.current);
    if (!behind) {
      delete html.dataset.bobby;
      setMask(canvas.current, "none");
      return;
    }
    html.dataset.bobby = "behind";
    let front: Set<Element> | null = null;
    let last = "";
    const tick = () => {
      const el = canvas.current;
      // the scene went away mid-run (3D turned off, lost context): nothing left to mask
      if (!el) {
        raf.current = 0;
        delete html.dataset.bobby;
        return;
      }
      const blocks = readBlocks();
      const L = layout.current;
      const now = frontBlocks(front, blocks, bodyBox(L.headX, L.headY, PPU));
      front = now;
      const behindOf = [...blocks].filter(([key]) => !now.has(key)).map(([, box]) => box);
      const mask = depthMask(el.clientWidth, el.clientHeight, behindOf);
      if (mask !== last) {
        last = mask;
        setMask(el, mask);
      }
      raf.current = requestAnimationFrame(tick);
    };
    tick();
  };
}
