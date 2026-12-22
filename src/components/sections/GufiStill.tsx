"use client";
import "./gufi-still.css";
import { useEffect, useRef } from "react";
import { OPEN_MS, SHUT_MS, watchHappy } from "@/components/mascot/gufi-happy";

/**
 * The footer's Gufi without 3D (phones, no WebGL, Save-Data): a still render of the live one, his
 * upper half and a little of his body below it (a 4:3 render: on phones the stage shows more of
 * him, footer.css; elsewhere it cuts him under his eyes). The picture has no eyes: they are two flat
 * ovals on top, placed and shaped as the 3D eyes land on it (variant A, high on the face), so they
 * can read what is above him from side to side and blink with transforms only (gufi-still.css). They
 * hold still off screen and with reduced motion. When the e-mail is copied he is happy for a moment
 * (data-happy): ^^ eyes and two hops.
 */
/* eslint-disable @next/next/no-img-element -- static export: next/image has no optimizer here */
export function GufiStill() {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) delete el.dataset.paused;
      else el.dataset.paused = "";
    });
    io.observe(el);
    let settled: ReturnType<typeof setTimeout>;
    const stopHappy = watchHappy(
      () => !("paused" in el.dataset),
      (happy) => {
        clearTimeout(settled);
        el.dataset.happy = happy ? "on" : "off";
        // his everyday look goes on once the ovals are open again
        if (!happy) settled = setTimeout(() => delete el.dataset.happy, SHUT_MS + OPEN_MS);
      },
    );
    return () => {
      io.disconnect();
      stopHappy();
      clearTimeout(settled);
    };
  }, []);
  return (
    <div ref={box} className="gufi-still" aria-hidden="true" data-paused="">
      <img src="/gufi/still.webp" alt="" width={1128} height={846} className="gufi-render" loading="lazy" decoding="async" />
      {["left", "right"].map((side) => (
        <span key={side} className={`gufi-eye gufi-eye-${side}`}>
          <span />
          <svg className="gufi-smile" viewBox="0 0 100 100">
            <path d="M8 76C18 14 82 14 92 76" />
          </svg>
        </span>
      ))}
    </div>
  );
}
