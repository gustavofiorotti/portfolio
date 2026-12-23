"use client";
import { useEffect, useRef } from "react";
import { count, createMeter, meter, note, report } from "./meter";
import "./meter.css";

/** ?debug=1: the panel with the numbers, to read on a real phone and send back with "copiar". */
export default function BobbyMeter() {
  const out = useRef<HTMLPreElement>(null);
  const copy = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let drawn = 0;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const m = meter.now;
      const doing = now - m.scrolledAt < 200 && m.doing !== "arremesso" ? "rolando" : m.doing === "rolando" ? "parado" : m.doing;
      count(m.page[doing], now - last);
      last = now;
      if (now - drawn < 500 || !out.current) return;
      drawn = now;
      out.current.textContent = report(m);
    };
    raf = requestAnimationFrame(tick);
    const onScroll = () => void (meter.now.scrolledAt = performance.now());
    const onSize = () => note("screen");
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onSize);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onSize);
    };
  }, []);

  const onCopy = () => {
    const text = `${report(meter.now)}\n${window.innerWidth}x${window.innerHeight} · ${navigator.userAgent}`;
    navigator.clipboard?.writeText(text).then(
      () => copy.current && (copy.current.textContent = "copiado"),
      () => copy.current && (copy.current.textContent = "não deu"),
    );
  };

  return (
    <div className="bobby-meter">
      <pre ref={out} />
      <button ref={copy} type="button" onClick={onCopy}>copiar</button>
      <button type="button" onClick={() => void (meter.now = createMeter())}>zerar</button>
    </div>
  );
}
