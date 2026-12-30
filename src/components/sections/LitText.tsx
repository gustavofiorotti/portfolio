"use client";

import { Fragment, useEffect, useRef, type ReactNode } from "react";
import { whileArriving } from "@/lib/arrival";
import { litProgress, wordOpacity } from "./lit-words";

/**
 * A paragraph in words LitText can light; screen readers get the whole sentence, not loose words (and
 * copying the text gets it once).
 */
export function LitParagraph({ text, className = "" }: { text: string; className?: string }) {
  return (
    <p className={className}>
      <span className="sr-only select-none">{text}</span>
      <span aria-hidden="true">
        {text.split(" ").map((word, i) => (
          <Fragment key={i}>
            {i > 0 && " "}
            <span data-word>{word}</span>
          </Fragment>
        ))}
      </span>
    </p>
  );
}

/**
 * Lights the LitParagraph words inside it one by one with the scroll (lit-words.ts). All lit without
 * JavaScript, with reduced motion, and when the visitor arrives with the text on the screen: then it
 * only waits for the scroll again after leaving by the bottom.
 */
export function LitText({ className, children }: { className?: string; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const words = [...el.querySelectorAll<HTMLElement>("[data-word]")];
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    let raf = 0;
    let here = false; // on the screen when the visitor arrived
    const draw = () => {
      raf = 0;
      const { top, height } = el.getBoundingClientRect();
      if (top >= window.innerHeight) here = false;
      const progress = here ? Infinity : litProgress(top, height, window.innerHeight, window.innerWidth);
      words.forEach((word, i) => {
        const opacity = calm.matches ? "" : wordOpacity(progress, i, words.length).toFixed(3);
        // most words stay as they are on most frames
        if (word.dataset.word !== opacity) word.style.opacity = word.dataset.word = opacity;
      });
    };
    const wake = () => {
      raf ||= requestAnimationFrame(draw);
    };
    const stopArriving = whileArriving(() => {
      const { top, bottom } = el.getBoundingClientRect();
      if (top < window.innerHeight && bottom > 0) here = true;
      wake();
    });
    draw();
    window.addEventListener("scroll", wake, { passive: true });
    window.addEventListener("resize", wake);
    calm.addEventListener("change", wake);
    return () => {
      stopArriving();
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", wake);
      window.removeEventListener("resize", wake);
      calm.removeEventListener("change", wake);
    };
  }, []);

  return (
    <div ref={box} className={className}>
      {children}
    </div>
  );
}
