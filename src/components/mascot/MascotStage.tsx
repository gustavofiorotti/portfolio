"use client";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { toggleTheme, useTheme } from "@/lib/theme-client";
import type { Pointer } from "./MascotScene";
import "./switch.css";
import { clickSwitch, createPressRequest, type PressRequest } from "./press";
import { createThrow } from "./throw";
import { scrollProgress } from "./walk";
import { hasWebGL } from "./webgl";
import { EggRing, useEggRing } from "./EggRing";
import { EGG_GOAL } from "./feelings";
import { Hearts, useHearts } from "./Hearts";
import { SpeechBubble, useSpeech } from "./SpeechBubble";
import type { Anchor, Layout } from "./ViewRig";
import { METER } from "./meter";
import { bobbyOff, choked, PHONE_PPU } from "./phone";
import { PhoneStage } from "./PhoneStage";
import { DESKTOP_PPU, setPPU } from "./ppu";
import { afterIntro, savesData, SceneBoundary } from "./stage-support";
import { useComeback } from "./use-comeback";
import { asksOpening, breakLight, preloadGame, whenTouched, setGamePhase, useGamePhase } from "@/game/ui/game-open";

const HELLO_KEY = "bobby-hello";
const WAVE_MS = 1600;
const PRELOAD_AT = 4; // clicks in a row: someone is up to something, the game starts to download

// ?jogo=abertura plays once per page load: Bobby is mounted again after the game
let reviewed = false;

// the switch and the bulb: furious, Bobby breaks the light instead (the game opens)
const flip = () => void (breakLight() || toggleTheme());

// three.js loads only after the page is up, in its own chunk
const MascotScene = dynamic(() => import("./MascotScene"), { ssr: false });
const BobbyMeter = process.env.BOBBY_METER ? dynamic(() => import("./BobbyMeter"), { ssr: false }) : null;

/**
 * The plush character next to the wall switch. On large screens with WebGL it is 3D:
 * pressing the switch makes it reach out and flip the theme. Otherwise a plain switch
 * does the job. The real control is always an HTML button.
 */
export function MascotStage() {
  const t = useTranslations("theme");
  const dark = useTheme() === "dark";
  const stage = useRef<HTMLDivElement>(null);
  const press = useRef<PressRequest>(createPressRequest());
  const pointer = useRef<Pointer>({ x: 0, y: 0, lastMove: 0, speed: 0 });
  const th = useRef(createThrow());
  const anchor = useRef<Anchor>({ x: 0, y: 0 });
  const layout = useRef<Layout>({ rootX: 0, rootY: 0, bounds: { left: 0, right: 0, floor: 0 }, progress: 0, walk: 0, moving: false, headX: 0, headY: 0 });
  const [ready, setReady] = useState(false);
  const [still, setStill] = useState(false);
  // plain: show the drawn HTML switch (small screens, no WebGL, or the 3D failed). On a desktop
  // that can run the 3D, the button stays an invisible hit area from the start, so the old
  // switch never flashes before Bobby arrives
  const [plain, setPlain] = useState(false);
  const [phone, setPhone] = useState(false); // below 1024 px: small, in a box of his own (PhoneStage)
  const [debug, setDebug] = useState(false);
  // shown: the canvas fades in after its first frame, so there is never a dark empty box
  const [shown, setShown] = useState(false);
  const disable3d = useCallback(() => {
    setReady(false);
    setShown(false);
    setPlain(true);
    Object.assign(th.current, createThrow()); // out in the middle of a throw: he comes back at home
  }, []);
  const waitForHim = useCallback(() => setPlain(false), []); // he is coming back, bulb and all
  const bringBack = useCallback(() => setReady(true), []);
  const comeback = useComeback({ onPhone: phone, leave: disable3d, wait: waitForHim, enter: bringBack });
  const onFirstFrame = useCallback(() => {
    pointer.current.lastMove = performance.now(); // he arrives awake, however long the page took to bring him
    setShown(true);
  }, []);
  const { line, say } = useSpeech();
  const { ring, count, clicking } = useEggRing();
  // click after click on him, the ones that land beside him would select the page's text (globals.css)
  const secret = useGamePhase() !== "idle" || clicking;
  useEffect(() => {
    if (!secret) return;
    const html = document.documentElement;
    html.dataset.bobbyEgg = "";
    return () => void delete html.dataset.bobbyEgg;
  }, [secret]);
  const { bursts, add: addHearts } = useHearts();
  const greet = useRef(0); // the scene waves until this time (performance.now ms)

  // hello, once per visit, as soon as he shows up after the opening (sessionStorage)
  useEffect(() => {
    if (!shown) return;
    let greeted = false;
    try {
      greeted = sessionStorage.getItem(HELLO_KEY) !== null;
    } catch {
      // private mode: he may greet again on the next visit, that is fine
    }
    let timer: ReturnType<typeof setTimeout> | undefined;
    const schedule = () => {
      // only with the tab in view: a hello in a background tab would be wasted
      if (document.visibilityState !== "visible") return;
      document.removeEventListener("visibilitychange", schedule);
      timer = setTimeout(() => {
        // the invitation to the sounds follows the hello by itself (useSpeech); said on an earlier
        // page, it is all that may be left to say
        if (greeted) return say("invite");
        // marked only once it really shows (a cancelled timer must not use up the hello)
        try {
          sessionStorage.setItem(HELLO_KEY, "1");
        } catch {
          // see above
        }
        greet.current = performance.now() + WAVE_MS;
        say("hello");
      }, 450); // a beat after he fades in
    };
    document.addEventListener("visibilitychange", schedule);
    schedule();
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", schedule);
    };
  }, [shown, say]);

  // decide when (and whether) the 3D comes in: WebGL, after load and the opening
  useEffect(() => {
    const big = window.matchMedia("(min-width: 1024px)");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    let idle: number | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let stopWaiting = () => {};
    // drops a 3D still on its way (waiting for the opening, or for the idle moment after it)
    const cancelStart = () => {
      stopWaiting();
      stopWaiting = () => {};
      if (idle !== undefined) window.cancelIdleCallback(idle);
      idle = undefined;
      clearTimeout(timer);
    };
    const start = () => {
      cancelStart();
      const small = !big.matches;
      setPhone(small);
      setPPU(small ? PHONE_PPU : DESKTOP_PPU);
      setDebug(METER && new URLSearchParams(location.search).has("debug"));
      const can3d = hasWebGL() && !savesData() && !(small && (bobbyOff(location.search) || choked()));
      setPlain(!can3d);
      if (!can3d) return;
      stopWaiting = afterIntro(() => {
        const run = () => setReady(true);
        // the scene chunk is already downloading (preloaded below): mount it right after the
        // opening, just one idle moment later so it never janks the landing
        if (typeof window.requestIdleCallback === "function") idle = window.requestIdleCallback(run, { timeout: small ? 2000 : 300 });
        else timer = setTimeout(run, 200);
      });
    };
    // crossing 1024 px also cancels the wait: otherwise the desktop Bobby came in over a
    // phone-sized page when the window got small during the opening
    const onSize = () => (cancelStart(), disable3d(), start());
    const onReduce = () => setStill(reduce.matches);
    onReduce();
    // decide right away whether the drawn switch is needed (both checks are synchronous), so
    // without WebGL it shows immediately instead of after the load event. It cannot be the initial
    // state: the server render has no window, and hydration must match it
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one sync decision after mount
    setPlain(!(big.matches && hasWebGL() && !savesData()));
    // no need to wait for every image: start now and fetch the 3D chunk while the opening plays
    // fetch the 3D chunk in the first idle moment (it parses off the opening's busiest frames),
    // unless the visitor asked to save data; a failed download just leaves the plain switch
    let preload: number | ReturnType<typeof setTimeout> | undefined;
    // (phones fetch it only when he is about to come in, after the opening)
    if (big.matches && hasWebGL() && !savesData()) {
      const fetchScene = () => void import("./MascotScene").catch(() => {});
      preload = typeof window.requestIdleCallback === "function" ? window.requestIdleCallback(fetchScene, { timeout: 1500 }) : setTimeout(fetchScene, 800);
    }
    start();
    big.addEventListener("change", onSize);
    reduce.addEventListener("change", onReduce);
    return () => {
      cancelStart();
      big.removeEventListener("change", onSize);
      reduce.removeEventListener("change", onReduce);
      if (preload !== undefined) {
        if (typeof window.cancelIdleCallback === "function") window.cancelIdleCallback(preload as number);
        clearTimeout(preload as ReturnType<typeof setTimeout>);
      }
    };
  }, [disable3d]);

  // the eyes follow the pointer, relative to the character (only while the 3D is on)
  useEffect(() => {
    if (!ready) return;
    let rect: DOMRect | undefined;
    // scroll progress drives where Bobby walks along the right edge (walk.ts)
    const onScroll = () => {
      const el = document.documentElement;
      layout.current.progress = scrollProgress(window.scrollY, el.scrollHeight, window.innerHeight);
    };
    // the stage box is Bobby's home: the full-viewport scene is framed on its center
    const onResize = () => {
      const { phone: room } = layout.current; // on phones PhoneStage keeps the anchor (PhoneRig)
      if (room) return;
      rect = stage.current?.getBoundingClientRect();
      if (rect) anchor.current = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
      onScroll();
    };
    onResize();
    // phones: he does not walk with the scroll, so nothing to measure while the page moves
    const onPageMove = phone ? () => void (layout.current.scrolledAt = performance.now()) : onScroll;
    window.addEventListener("scroll", onPageMove, { passive: true });
    // the page grows without scrolling (fonts, images, the GitHub chart): keep the progress right
    const grow = new ResizeObserver(onScroll);
    if (!phone) grow.observe(document.documentElement);
    const onMove = (e: PointerEvent) => {
      // read on the spot: when the phone turns, its new home is measured after the resize event
      if (layout.current.phone) rect = new DOMRect(anchor.current.x - 0.45 * PHONE_PPU, anchor.current.y + 0.3 * PHONE_PPU, 0, 0);
      if (!rect) return;
      const x = Math.max(-1, Math.min(1, ((e.clientX - (rect.left + rect.width * 0.35)) / window.innerWidth) * 2.4));
      const y = Math.max(-1, Math.min(1, (-(e.clientY - (rect.top + rect.height / 2)) / window.innerHeight) * 2.4));
      const p = pointer.current;
      p.speed = Math.hypot(x - p.x, y - p.y);
      p.x = x;
      p.y = y;
      p.lastMove = performance.now();
    };
    // scrolling, typing or touching also counts as someone being there (keeps him awake)
    const onActivity = () => {
      const p = pointer.current;
      p.speed = 0.05;
      p.lastMove = performance.now();
    };
    const activity = ["scroll", "keydown", "touchstart"] as const;
    activity.forEach((type) => window.addEventListener(type, onActivity, { passive: true }));
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("resize", onResize);
    return () => {
      activity.forEach((type) => window.removeEventListener(type, onActivity));
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", onPageMove);
      grow.disconnect();
      const html = document.documentElement;
      delete html.dataset.bobby;
      delete html.dataset.bobbyHover;
      delete html.dataset.bobbyDrag;
      th.current = createThrow(); // the scene went away mid-throw: next time he starts at home
    };
  }, [ready, phone]);

  // while he runs home he passes behind the page's blocks, seen faintly through them (DepthShade)
  const onBehind = useCallback((behind: boolean) => {
    if (behind) document.documentElement.dataset.bobby = "behind";
    else delete document.documentElement.dataset.bobby;
  }, []);

  // every click on the switch, from the HTML button or from the 3D switch, goes through this one
  // door (press.ts): one physical click = one flip, in any mode. With Bobby on (and motion allowed)
  // he presses it; otherwise (no 3D, reduced motion) the theme flips at once
  const direct = !ready || still;
  const safetyNets = useRef(new Set<ReturnType<typeof setTimeout>>());
  const clickSwitchNow = useCallback(() => {
    if (clickSwitch(press.current, performance.now(), direct, flip) !== "queued") return;
    // safety net: if the scene stops taking requests (stalled GPU), flip for whatever is left
    const asked = performance.now();
    const id = setTimeout(() => {
      safetyNets.current.delete(id);
      if (press.current.pending > 0 && press.current.at < asked) {
        for (; press.current.pending > 0; press.current.pending--) flip();
      }
    }, 3000); // he may first have to walk to the switch
    safetyNets.current.add(id);
  }, [direct]);
  // pending safety nets die with the stage
  useEffect(() => {
    const nets = safetyNets.current;
    return () => nets.forEach(clearTimeout);
  }, []);

  // the 20th click in a row: he blows up and goes for the light. The game downloads while he gets angry
  const blowUp = useCallback(() => {
    preloadGame();
    setGamePhase("armed");
    clickSwitchNow();
  }, [clickSwitchNow]);
  const onClicks = useCallback((n: number) => {
    count(n);
    if (n >= PRELOAD_AT) preloadGame();
    if (n !== EGG_GOAL) return;
    say("eggDone");
    blowUp();
  }, [count, say, blowUp]);
  // ?jogo=abertura: straight to the opening, to review it (never in production)
  useEffect(() => {
    if (!shown || reviewed || !asksOpening()) return;
    const open = () => {
      reviewed = true;
      blowUp();
    };
    preloadGame();
    // no browser lets a page make a sound before a click: the link waits for one (GameGate asks for it)
    if (navigator.userActivation?.hasBeenActive === false) return whenTouched(open);
    open();
  }, [shown, blowUp]);

  const label = dark ? t("turnOn") : t("turnOff");

  const scene = ready && (
    <SceneBoundary onError={disable3d}>
      <MascotScene
        key={phone ? "phone" : "desktop"}
        dark={dark}
        onToggle={flip}
        onContextLost={comeback.onLost}
        press={press}
        pointer={pointer}
        still={still}
        th={th}
        anchor={anchor}
        layout={layout}
        onBehind={onBehind}
        onFirstFrame={onFirstFrame}
        onSay={say}
        onClicks={onClicks}
        onHearts={addHearts}
        greet={greet}
        phone={phone}
        light={comeback.light}
        onChoke={comeback.onChoke}
      />
    </SceneBoundary>
  );

  return (
    <>
      {scene && !phone && <div className={`mascot-canvas ${shown ? "is-shown" : ""}`} aria-hidden="true">{scene}</div>}
      {ready && shown && <SpeechBubble line={line} layout={layout} />}
      {ready && shown && <EggRing ring={ring} layout={layout} />}
      {ready && shown && <Hearts bursts={bursts} layout={layout} />}
      {BobbyMeter && debug && <BobbyMeter />}
      {phone && (
        <PhoneStage layout={layout} anchor={anchor} th={th} shown={shown} plain={plain} still={still} dark={dark} label={t("switch")} title={label} onPress={clickSwitchNow}>
          {scene}
        </PhoneStage>
      )}
      <div ref={stage} className="mascot-stage">
        {/* the porcelain switch is this button, with or without the 3D Bobby: fixed on the screen
            (the 3D one followed his camera and slid as he walked with the scroll) */}
        <button
          type="button"
          onClick={clickSwitchNow}
          // holding Enter/Space repeats the click: only the first press counts
          onKeyDown={(e) => e.repeat && (e.key === "Enter" || e.key === " ") && e.preventDefault()}
          aria-label={t("switch")}
          aria-pressed={dark}
          title={label}
          tabIndex={0}
          className={`mascot-switch ${plain ? "is-plain" : ""}`}
        >
          <span className="mascot-well">
            <span className="mascot-rocker" data-on={dark}>
              {/* no symbol: the raised half (glossy, red band) is the active theme */}
              <span className="mascot-half mascot-half-top" />
              <span className="mascot-half mascot-half-bottom" />
            </span>
          </span>
        </button>
      </div>
    </>
  );
}
