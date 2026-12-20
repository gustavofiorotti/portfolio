"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type FocusEvent, type PointerEvent } from "react";
import pt from "@/messages/pt.json";
import en from "@/messages/en.json";
import { BrandLogo } from "@/components/header/BrandLogo";
import { AddressLine } from "./AddressLine";
import { ANGRY_MS, FALLEN_LEVEL, LIT_MS, REACH_MS, SLAM_MS, fallKeyframes, handKeyframes, offDelay, planTopple, type Fallen, type Topple } from "./bobby-slam";
import { DIGITS, planBurst } from "./led-flicker";
import { localeFromPath, notFoundTitle } from "./locale";
import { useDarkRoom } from "./useDarkRoom";
import "@/components/mascot/switch.css";
import "./not-found.css";

const TEXT = { pt: pt.notFound, en: en.notFound };
const HOME = { pt: "/", en: "/en" };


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
 * cursor or finger is a flashlight. The visitor can turn the room light on at Bobby's switch; he
 * gets angry and turns it off again (bobby-slam.ts), and the second time he slams it so hard the
 * last 4 falls off the sign, knocking the address and the home button, until the page reloads.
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
  const [away, setAway] = useState(false);
  const [fallen, setFallen] = useState<Fallen | null>(null);
  const [knocked, setKnocked] = useState<Topple["knocked"]>({});
  const [tilt, setTilt] = useState(false);

  const root = useRef<HTMLDivElement>(null);
  const ledBox = useRef<HTMLDivElement>(null);
  const switchBox = useRef<HTMLDivElement>(null);
  const faceBox = useRef<HTMLDivElement>(null);
  const hand = useRef<HTMLSpanElement>(null);
  const four = useRef<HTMLSpanElement>(null);
  const home = useRef<HTMLDivElement>(null);
  const letters = useRef<(HTMLSpanElement | null)[]>([]);
  const timers = useRef<number[]>([]);
  // how many times Bobby has turned the light off in this visit
  const offs = useRef(0);
  const room = useDarkRoom({ ledBox, switchBox, faceBox, reduce, onFace: setSquint });

  const { canvas, aim: aimAt, setDark, dip, setLed: spill } = room;
  const setLed = useCallback(
    (digit: number, level: number) => {
      spill(digit, level);
      root.current?.style.setProperty(`--l${digit}`, level.toFixed(3));
    },
    [spill],
  );
  // once the last 4 has fallen it stays all but dark, and only the other two digits fail
  const steadyLed = useCallback(() => {
    for (let i = 0; i < DIGITS; i++) setLed(i, fallen && i === DIGITS - 1 ? FALLEN_LEVEL : 1);
  }, [setLed, fallen]);
  const working = fallen ? DIGITS - 1 : DIGITS;

  // the faulty LED: one digit at a time drops out or browns out while the others hold; never with
  // the room lit or with reduced motion
  useEffect(() => {
    steadyLed();
    if (lit || reduce) return;
    let t = 0;
    let burst = planBurst(Math.random, working);
    let i = 0;
    const next = () => {
      if (i >= burst.steps.length) {
        burst = planBurst(Math.random, working);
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
  }, [lit, reduce, setLed, steadyLed, working]);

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
    // the visitor turns the light on; Bobby only ever turns it off, angry
    const slam = offs.current === 1;
    setDark(false);
    setLit(true);
    setLean(false);
    setMood("shock");
    // the room light catches with a single dip, never a strobe
    if (!reduce) later(dip, 160);
    later(() => setMood("angry"), ANGRY_MS);
    later(() => {
      if (!reduce) {
        setLean(true);
        reach(slam);
      }
    }, LIT_MS);
    const off = offDelay(slam, reduce);
    later(lightsOff, off);
    later(() => setMood("smug"), off + 1400);
    later(() => setMood("calm"), off + 4200);
  };

  const lightsOff = () => {
    setDark(true);
    setLit(false);
    setLean(false);
    setMood("angry");
    offs.current += 1;
    if (offs.current === 2) topple();
  };

  /**
   * Bobby's right hand flies to the top half of the rocker and back, squashing on it. While it is
   * away his picture loses the part the hand covered and fur from beside it fills the spot
   * (data-away), so nothing of the hand stays on his body.
   */
  const reach = (slam: boolean) => {
    const el = hand.current;
    const target = switchBox.current?.querySelector(".mascot-half-top") ?? switchBox.current;
    if (!el || !target || typeof el.animate !== "function") return;
    const from = el.getBoundingClientRect();
    const to = target.getBoundingClientRect();
    const dx = to.left + to.width / 2 - (from.left + from.width / 2);
    const dy = to.top + to.height / 2 - (from.top + from.height / 2);
    const ms = slam ? SLAM_MS : REACH_MS;
    setAway(true);
    el.animate(handKeyframes(dx, dy, slam), { duration: ms });
    later(() => setAway(false), ms);
  };

  /** The second slam: the last 4 falls to the floor, knocking the address and the button. */
  const topple = () => {
    const el = four.current;
    const page = root.current;
    if (!el || !page) return;
    const plan = planTopple({
      four: el.getBoundingClientRect(),
      letters: letters.current.filter((l): l is HTMLSpanElement => !!l).map((l) => l.getBoundingClientRect()),
      home: home.current?.getBoundingClientRect() ?? null,
      floor: page.getBoundingClientRect(),
      phone: window.innerWidth < 768,
    });
    // reduced motion: the end state, at once
    if (reduce || typeof el.animate !== "function") {
      setKnocked(plan.knocked);
      setTilt(true);
      setFallen(plan.fallen);
      return;
    }
    el.animate(fallKeyframes(plan.fallen), { duration: plan.landAt });
    later(() => setKnocked(plan.knocked), plan.knockAt);
    later(() => setTilt(true), plan.tiltAt);
    later(() => setFallen(plan.fallen), plan.landAt);
  };

  const aim = (e: PointerEvent) => aimAt(e.clientX, e.clientY);
  // keyboard users get the flashlight on the control they reach, so its focus ring shows
  const aimFocus = (e: FocusEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    aimAt(r.left + r.width / 2, r.top + r.height / 2);
  };

  return (
    <div ref={root} className="nf-root" data-lit={lit} data-tilt={tilt} onPointerMove={aim} onPointerDown={aim}>
      <title>{notFoundTitle(TEXT[locale].title)}</title>
      <canvas ref={canvas} className="nf-dark" aria-hidden="true" />

      <a className="nf-brand" href={HOME[locale]} aria-label={TEXT[locale].brand}>
        <BrandLogo />
        <span>gus.poke.site</span>
      </a>

      <main className="nf-content">
        <div ref={ledBox} className="nf-led" role="img" aria-label="404">
          {["4", "0", "4"].map((glyph, i) => (
            <span
              key={i}
              ref={i === DIGITS - 1 ? four : undefined}
              className="nf-digit"
              data-digit={i}
              aria-hidden="true"
              style={i === DIGITS - 1 && fallen ? { transform: `translate(${fallen.dx}px, ${fallen.dy}px) rotate(${fallen.turn}deg)` } : undefined}
            >
              <span className="nf-spill" />
              {glyph}
              <span className="nf-led-lit">{glyph}</span>
            </span>
          ))}
        </div>
        <h1 className="sr-only">
          <Both k="title" />
        </h1>
        <AddressLine path={path} knocked={knocked} letterRef={(i) => (el) => void (letters.current[i] = el)} />
        <p className="nf-message">
          <Both k="message" />
        </p>
        <div ref={home} className="nf-actions">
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
          data-away={away}
          aria-hidden="true"
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- static export, images are unoptimized */}
          <img src="/not-found/bobby.webp" alt="" width={720} height={720} draggable={false} />
          {/* fur from just inside his body, over the spot his hand leaves while it is away */}
          <span className="nf-patch" />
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
