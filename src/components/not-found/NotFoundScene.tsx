"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type FocusEvent, type PointerEvent } from "react";
import pt from "@/messages/pt.json";
import en from "@/messages/en.json";
import { BrandLogo } from "@/components/header/BrandLogo";
import { DIGITS, planBurst } from "./led-flicker";
import { localeFromPath, notFoundTitle } from "./locale";
import { useDarkRoom } from "./useDarkRoom";
import "@/components/mascot/switch.css";
import "./not-found.css";

const TEXT = { pt: pt.notFound, en: en.notFound };
const HOME = { pt: "/", en: "/en" };

/** How long the room light stays on before Bobby reaches for the switch. */
export const LIT_MS = 4200;
/** Bobby's hand trip to the switch and back; it presses at PRESS_AT of the way. */
const REACH_MS = 1100;
const PRESS_AT = 0.55;
/** When the room goes dark again, from the visitor's press. */
export const OFF_MS = LIT_MS + Math.round(REACH_MS * PRESS_AT);

type Mood = "calm" | "shock" | "angry" | "smug";

const noSubscribe = () => () => {};
const REDUCE = "(prefers-reduced-motion: reduce)";
function subscribeReduce(cb: () => void) {
  const mq = window.matchMedia(REDUCE);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}

/** Both languages are in the HTML; CSS shows the one <html data-locale> asks for (locale.ts). */
function Both({ k }: { k: keyof typeof pt.notFound }) {
  return (
    <>
      <span data-l="pt">{TEXT.pt[k]}</span>
      <span data-l="en" lang="en">{TEXT.en[k]}</span>
    </>
  );
}

/**
 * The 404: Bobby turned off the lights. A faulty LED "404" lights a little of the dark room; the
 * cursor or finger is a flashlight. Finding Bobby and his switch turns the room light on for a
 * few seconds (the LED holds steady), then he turns it off again and the LED goes back to failing.
 */
export function NotFoundScene() {
  const path = useSyncExternalStore(noSubscribe, () => window.location.pathname, () => "");
  const locale = path ? localeFromPath(path) : "pt";
  const reduce = useSyncExternalStore(subscribeReduce, () => window.matchMedia(REDUCE).matches, () => false);
  const [lit, setLit] = useState(false);
  const [mood, setMood] = useState<Mood>("calm");
  const [lean, setLean] = useState(false);
  const [blink, setBlink] = useState(false);
  const [squint, setSquint] = useState(false);

  const root = useRef<HTMLDivElement>(null);
  const ledBox = useRef<HTMLDivElement>(null);
  const switchBox = useRef<HTMLDivElement>(null);
  const faceBox = useRef<HTMLDivElement>(null);
  const hand = useRef<HTMLSpanElement>(null);
  const timers = useRef<number[]>([]);
  const room = useDarkRoom({ ledBox, switchBox, faceBox, reduce, onFace: setSquint });

  const { canvas, aim: aimAt, setDark, dip, setLed: spill } = room;
  const setLed = useCallback(
    (digit: number, level: number) => {
      spill(digit, level);
      root.current?.style.setProperty(`--l${digit}`, level.toFixed(3));
    },
    [spill],
  );
  const steadyLed = useCallback(() => {
    for (let i = 0; i < DIGITS; i++) setLed(i, 1);
  }, [setLed]);

  // the faulty LED: one digit at a time drops out or browns out while the others hold; never with
  // the room lit or with reduced motion
  useEffect(() => {
    steadyLed();
    if (lit || reduce) return;
    let t = 0;
    let burst = planBurst();
    let i = 0;
    const next = () => {
      if (i >= burst.steps.length) {
        burst = planBurst();
        i = 0;
      }
      const step = burst.steps[i++];
      setLed(burst.digit, step.level);
      t = window.setTimeout(next, step.ms);
    };
    t = window.setTimeout(next, 900);
    return () => {
      clearTimeout(t);
      steadyLed();
    };
  }, [lit, reduce, setLed, steadyLed]);

  // Bobby blinks now and then
  useEffect(() => {
    if (reduce) return;
    let t = 0;
    let open = 0;
    const loop = () => {
      setBlink(true);
      open = window.setTimeout(() => setBlink(false), 150);
      t = window.setTimeout(loop, 2800 + Math.random() * 3000);
    };
    t = window.setTimeout(loop, 1800);
    return () => {
      clearTimeout(t);
      clearTimeout(open);
    };
  }, [reduce]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms));

  const press = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    if (lit) {
      // the visitor can turn it off too
      setDark(true);
      setLit(false);
      setLean(false);
      setMood("calm");
      return;
    }
    setDark(false);
    setLit(true);
    setLean(false);
    setMood("shock");
    // the room light catches with a single dip, never a strobe
    if (!reduce) later(dip, 160);
    later(() => setMood("angry"), 900);
    // Bobby leans in and his right hand flies to the switch, presses it and comes back; with
    // reduced motion the light just goes off
    const off = reduce ? LIT_MS + 350 : OFF_MS;
    later(() => {
      setLean(true);
      if (!reduce) reach();
    }, LIT_MS);
    later(() => {
      setDark(true);
      setLit(false);
    }, off);
    later(() => {
      setLean(false);
      setMood("smug");
    }, off + 120);
    later(() => setMood("calm"), off + 2800);
  };

  /** The hand's trip to the top half of the rocker (the lit side) and back, with a squash on the press. */
  const reach = () => {
    const el = hand.current;
    const target = switchBox.current?.querySelector(".mascot-half-top") ?? switchBox.current;
    if (!el || !target || typeof el.animate !== "function") return;
    const from = el.getBoundingClientRect();
    const to = target.getBoundingClientRect();
    const dx = to.left + to.width / 2 - (from.left + from.width / 2);
    const dy = to.top + to.height / 2 - (from.top + from.height / 2);
    const at = (x: number, y: number, sx = 1, sy = 1) => `translate(${x}px, ${y}px) scale(${sx}, ${sy})`;
    el.animate(
      [
        { transform: at(0, 0), easing: "cubic-bezier(.3,.7,.2,1)" },
        { transform: at(dx, dy), offset: PRESS_AT - 0.1, easing: "ease-in" },
        { transform: at(dx, dy + 4, 1.1, 0.84), offset: PRESS_AT, easing: "ease-out" },
        { transform: at(dx, dy), offset: PRESS_AT + 0.1, easing: "cubic-bezier(.4,0,.2,1)" },
        { transform: at(0, 0) },
      ],
      { duration: REACH_MS },
    );
  };

  const aim = (e: PointerEvent) => aimAt(e.clientX, e.clientY);
  // keyboard users get the flashlight on the control they reach, so its focus ring shows
  const aimFocus = (e: FocusEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    aimAt(r.left + r.width / 2, r.top + r.height / 2);
  };

  return (
    <div ref={root} className="nf-root" data-lit={lit} onPointerMove={aim} onPointerDown={aim}>
      <title>{notFoundTitle(TEXT[locale].title)}</title>
      <canvas ref={canvas} className="nf-dark" aria-hidden="true" />

      <a className="nf-brand" href={HOME[locale]} aria-label={TEXT[locale].brand}>
        <BrandLogo />
        <span>gus.poke.site</span>
      </a>

      <main className="nf-content">
        <div ref={ledBox} className="nf-led" role="img" aria-label="404">
          {["4", "0", "4"].map((glyph, i) => (
            <span key={i} className="nf-digit" data-digit={i} aria-hidden="true">
              <span className="nf-spill" />
              {glyph}
              <span className="nf-led-lit">{glyph}</span>
            </span>
          ))}
        </div>
        <h1 className="sr-only">
          <Both k="title" />
        </h1>
        <p className="nf-path">
          <span className="nf-host">gus.poke.site</span>
          <span>{path}</span>
        </p>
        <p className="nf-message">
          <Both k="message" />
        </p>
        <div className="nf-actions">
          <a className="nf-home" data-l="pt" href={HOME.pt} onFocus={aimFocus}>
            {TEXT.pt.home}
          </a>
          <a className="nf-home" data-l="en" href={HOME.en} lang="en" onFocus={aimFocus}>
            {TEXT.en.home}
          </a>
        </div>
      </main>

      <div className="nf-corner">
        <div
          className="nf-bobby"
          data-mood={mood}
          data-lean={lean}
          data-squint={squint && !lit}
          data-blink={blink}
          aria-hidden="true"
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- static export, images are unoptimized */}
          <img src="/not-found/bobby.webp" alt="" width={720} height={720} draggable={false} />
          <div ref={faceBox} className="nf-face" />
          <span className="nf-eye nf-eye-l" />
          <span className="nf-eye nf-eye-r" />
        </div>
        <div ref={switchBox} className="nf-switch-slot">
          <button
            type="button"
            className="mascot-switch is-plain"
            onClick={press}
            onFocus={aimFocus}
            aria-pressed={lit}
            aria-label={TEXT[locale].lightSwitch}
          >
            <span className="mascot-well">
              <span className="mascot-rocker" data-on={!lit}>
                <span className="mascot-half mascot-half-top" />
                <span className="mascot-half mascot-half-bottom" />
              </span>
            </span>
          </button>
        </div>
        {/* his right hand, a copy of that part of the picture, so it can travel to the switch */}
        <span ref={hand} className="nf-hand" aria-hidden="true" />
      </div>
    </div>
  );
}
