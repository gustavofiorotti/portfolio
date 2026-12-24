import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { ANGRY_MS, FALL, LIT_MS, REACH_MS, SLAM_MS, fallKeyframes, handKeyframes, offDelay, planTopple, type Fallen, type Topple } from "./bobby-slam";
import type { Box } from "./landing";
import { play } from "@/lib/sound";

export type Mood = "calm" | "shock" | "angry" | "smug";

type Refs = {
  root: RefObject<HTMLElement | null>;
  switchBox: RefObject<HTMLElement | null>;
  hand: RefObject<HTMLElement | null>;
  four: RefObject<HTMLElement | null>;
  home: RefObject<HTMLElement | null>;
  /** What the fallen 4 must not cover (client px): Bobby, his switch and the room's things on the floor. */
  avoid: RefObject<() => Box[]>;
};

/** Where the last 4 lies once it has fallen, measured from where it stood on the sign. */
function measureTopple({ root, home, avoid }: Refs, el: HTMLElement): Topple | null {
  const page = root.current;
  if (!page) return null;
  // where it stood: measured without its fall
  const was = el.style.transform;
  el.style.transform = "none";
  const four = el.getBoundingClientRect();
  el.style.transform = was;
  return planTopple({
    four,
    letters: [...page.querySelectorAll<HTMLElement>(".nf-letter")].map((l) => {
      const { left, right, top, bottom } = l.getBoundingClientRect();
      return { left, right, top, bottom, key: Number(l.dataset.key) };
    }),
    home: home.current?.getBoundingClientRect() ?? null,
    page: page.getBoundingClientRect(),
    avoid: avoid.current(),
  });
}

/**
 * The room light and Bobby (bobby-slam.ts): the visitor turns the light on, Bobby angrily turns it
 * off; the second time he slams the switch and the last 4 falls, knocking the address and the home
 * button until the page reloads. While his hand or the 4 is moving the switch ignores clicks, so a
 * click can't cut the sequence short (a hand stuck away, a 4 that never lands).
 */
export function useBobbySlam(refs: Refs, { reduce, setDark, lightUp }: { reduce: boolean; setDark: (dark: boolean) => void; lightUp: () => number }) {
  const [lit, setLitState] = useState(false);
  // the light now, ahead of the render: a held switch can flip it again before React draws
  const litNow = useRef(false);
  const setLit = (on: boolean) => {
    litNow.current = on;
    setLitState(on);
  };
  const [mood, setMood] = useState<Mood>("calm");
  const [lean, setLean] = useState(false);
  const [away, setAway] = useState(false);
  const [fallen, setFallen] = useState<Fallen | null>(null);
  const [knocked, setKnocked] = useState<Topple["knocked"]>({});
  const [tilt, setTilt] = useState(false);
  const timers = useRef<number[]>([]);
  // how many times Bobby has turned the light off in this visit
  const offs = useRef(0);
  // the hand on its way to the switch, or the 4 falling
  const busy = useRef(false);
  // the floor changed while the 4 was falling: lay it again once it lands
  const stale = useRef(false);
  // when the room itself is lit (Date.now): the bulb takes a moment to catch, and Bobby waits for it
  const litAt = useRef(0);
  // the light is on and the visitor still holds the switch: Bobby waits for the release
  const held = useRef(false);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  /** Lays the fallen 4 again, on a floor that changed (a turned phone, a resized window, a room just made). */
  const layAgain = useCallback(() => {
    const el = refs.four.current;
    if (busy.current) stale.current = true;
    if (!el?.style.transform || busy.current) return;
    const plan = measureTopple(refs, el);
    if (plan) setFallen(plan.fallen);
  }, [refs]);
  useEffect(() => {
    window.addEventListener("resize", layAgain);
    return () => window.removeEventListener("resize", layAgain);
  }, [layAgain]);

  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms));

  const reach = (slam: boolean) => {
    const el = refs.hand.current;
    const target = refs.switchBox.current?.querySelector(".mascot-half-top") ?? refs.switchBox.current;
    if (!el || !target || typeof el.animate !== "function") return;
    const from = el.getBoundingClientRect();
    const to = target.getBoundingClientRect();
    const dx = to.left + to.width / 2 - (from.left + from.width / 2);
    const dy = to.top + to.height / 2 - (from.top + from.height / 2);
    const ms = slam ? SLAM_MS : REACH_MS;
    busy.current = true;
    setAway(true);
    el.animate(handKeyframes(dx, dy, slam), { duration: ms });
    later(() => {
      setAway(false);
      // a falling 4 keeps the switch busy until it lands
      if (offs.current !== 2 || reduce) busy.current = false;
    }, ms);
  };

  const topple = () => {
    const el = refs.four.current;
    const plan = el && measureTopple(refs, el);
    if (!el || !plan) return;
    // reduced motion: the end state, at once
    if (reduce || typeof el.animate !== "function") {
      setKnocked(plan.knocked);
      setTilt(true);
      setFallen(plan.fallen);
      play("clang", 0.5);
      return;
    }
    busy.current = true;
    stale.current = false;
    el.animate(fallKeyframes(plan.fallen), { duration: plan.landAt });
    play("sway");
    later(() => {
      setKnocked(plan.knocked);
      play("letters", Object.keys(plan.knocked).length);
    }, plan.knockAt);
    later(() => play("clang"), FALL.wobble + FALL.drop);
    later(() => setTilt(true), plan.tiltAt);
    later(() => {
      setFallen(((stale.current && measureTopple(refs, el)) || plan).fallen);
      busy.current = false;
      play("clang", 0.35); // the bounce
    }, plan.landAt);
  };

  const lightsOff = () => {
    setDark(true);
    setLit(false);
    setLean(false);
    setMood("angry");
    offs.current += 1;
    play("switch", 0);
    if (!reduce) play("slap", offs.current === 2 ? 1 : 0); // with less motion his hand stays
    if (offs.current === 2) topple();
  };

  // Bobby's answer to the light: shock, anger, his hand, the light off (the second time, a slam)
  const answer = () => {
    const slam = offs.current === 1;
    const wait = Math.max(0, litAt.current - Date.now());
    if (wait) {
      setMood("calm");
      later(() => setMood("shock"), wait);
    } else setMood("shock");
    later(() => {
      setMood("angry");
      play("complain", slam ? 2 : 1);
    }, wait + ANGRY_MS);
    later(() => {
      if (!reduce) {
        setLean(true);
        reach(slam);
      }
    }, wait + LIT_MS);
    const off = wait + offDelay(slam, reduce);
    later(lightsOff, off);
    later(() => setMood("smug"), off + 1400);
    later(() => setMood("calm"), off + 4200);
  };

  /** Let go of the switch held since it turned the light on: now Bobby answers. */
  const release = () => {
    if (!held.current) return;
    held.current = false;
    answer();
  };

  // a window left or a hidden tab is a release: the light is never held on for good
  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === "hidden") release();
    };
    window.addEventListener("blur", release);
    document.addEventListener("visibilitychange", onHide);
    return () => {
      window.removeEventListener("blur", release);
      document.removeEventListener("visibilitychange", onHide);
    };
  });

  /**
   * The switch pressed: the light on, or off. `hold`: the visitor still holds the switch, so Bobby
   * waits for release() before answering.
   */
  const press = (hold = false) => {
    if (busy.current) return;
    timers.current.forEach(clearTimeout);
    timers.current = [];
    held.current = false;
    if (litNow.current) {
      // the visitor can turn it off too, before Bobby gets there
      play("switch", 0);
      setDark(true);
      setLit(false);
      setLean(false);
      setMood("calm");
      return;
    }
    // the visitor turns the light on; Bobby only ever turns it off, angry
    // the room light catches: the bulb first, then the whole room lights up (light-catch.ts)
    const wait = lightUp();
    litAt.current = Date.now() + wait;
    play("switch", 1);
    if (wait) play("bulb");
    setLit(true);
    setLean(false);
    if (hold) held.current = true;
    else answer();
  };

  const isBusy = () => busy.current;
  const isLit = () => litNow.current;

  return { lit, mood, lean, away, fallen, knocked, tilt, press, release, isBusy, isLit, layAgain };
}
