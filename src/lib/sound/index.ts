"use client";
import { useSyncExternalStore } from "react";
import { chooseSound, onSoundChoice, soundChoice } from "./choice";
import type { Engine } from "./engine";
import type { Sound } from "./recipes";
import { speakers } from "./speakers";

/** One choice for the site and the game. Without one, the site is silent; the game and the 404 are not. */
export { soundChosen } from "./choice";

const GESTURES = ["pointerdown", "pointerup", "touchend", "keydown"] as const;
const PRESSES = ["pointerdown", "keydown"] as const;
const MOVES = ["pointermove", "pointerdown", "keydown", "scroll"] as const;
/** The second is cmdk's own: Enter on an item of the ⌘K menu, which is not a click. */
const CLICKS = ["click", "cmdk-item-select"] as const;
/** Nothing to play for this long: the audio of the device is let go. */
const IDLE_MS = 8000;
/** A sound later than this (engine or device still waking up) is worse than none. */
const LATE_MS = 400;
/** Except the answer to turning the sounds on: it may wait for the download. */
const ANSWER_LATE_MS = 4000;
/** What goes on by itself (the snore, the faulty sign) stops this long after the visitor's last move. */
const ALONE_MS = 90_000;
/** What answers a click with the short click of the filters, unless it has a sound of its own. */
const CLICKABLE = 'a[href], button, [role="button"], [role="option"]';
/** The light switches: they sound when the light changes, not when they are clicked. */
const SWITCHES = ".mascot-switch, .bobby-bulb";
/** The game has sounds of its own: its overlay, and the button that asks to begin, which is outside it. */
const GAME = ".game, .game-ask";

type Wanted = { name: Sound; amount: number; at: number };

let byDefault = false; // for who never chose, on the page that is open. Never stored: the choice is the game's too
const listeners = new Set<() => void>();
let ctx: AudioContext | null = null;
let engine: Engine | null = null;
let create: ((ctx: BaseAudioContext, output: AudioNode) => Engine) | null = null;
let loading: Promise<void> | null = null;
let idle: ReturnType<typeof setTimeout> | undefined;
let waiting: Wanted[] = [];
let movedAt = 0;
let answered = false; // something played since the last click
let started = false; // the audio has run on this page: from here on, sounds do come out
let waking = false; // this press found the sounds chosen but not started yet
let tried = false; // a click already asked for the audio: if it is not running, it may never run

export function soundOn(): boolean {
  return typeof window !== "undefined" && (soundChoice() ?? byDefault);
}

/** Whether sounds come out now. Chosen on an earlier visit, they still wait for the first gesture. */
const heard = () => started && soundOn();

const changed = () => listeners.forEach((l) => l());

function rest(after: number) {
  clearTimeout(idle);
  idle = setTimeout(() => void ctx?.suspend().catch(() => {}), after);
}

function flush() {
  if (!engine || ctx?.state !== "running") return;
  if (!started) {
    started = true;
    changed();
  }
  const now = performance.now();
  for (const { name, amount, at } of waiting) {
    if (now - at <= (name === "on" ? ANSWER_LATE_MS : LATE_MS)) engine.play(name, amount);
  }
  waiting = [];
}

function build() {
  if (!engine && ctx && create) engine = create(ctx, speakers(ctx));
  flush();
}

/** The sounds themselves are downloaded only by who has them on. */
function load() {
  loading ??= import("./engine").then(
    (m) => {
      create = m.createEngine;
      build();
    },
    () => {
      loading = null; // no network: the site goes on in silence
    },
  );
}

function wake() {
  if (!ctx) return;
  // "interrupted" (a call, Siri) is a state of Safari alone
  if (ctx.state !== "running") void ctx.resume().then(flush, () => {});
  rest(IDLE_MS);
}

/** Runs inside a gesture, the only moment browsers let the audio start. */
function gesture() {
  if (!soundOn() || document.hidden) return;
  load();
  if (!ctx) {
    if (!window.AudioContext) return;
    // iPhone: obeys the silent switch and does not stop the visitor's own music
    const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
    if (session) session.type = "ambient";
    try {
      ctx = new AudioContext({ latencyHint: "interactive" });
    } catch {
      return;
    }
    build();
  }
  wake();
}

/** Plays a sound now or never: with the sounds off, the tab hidden or no gesture yet, nothing happens. */
export function play(name: Sound, amount = 1) {
  answered = true;
  if (!ctx || !soundOn() || document.hidden) return;
  waiting.push({ name, amount, at: performance.now() });
  wake();
  flush();
}

/** Plays something nobody asked for, only while there seems to be somebody there. */
export function ambient(name: Sound, amount = 1) {
  if (performance.now() - movedAt < ALONE_MS) play(name, amount);
}

/** Stops `name` halfway, if it is what Bobby is saying. */
export const hush = (name: Sound) => engine?.hush(name);

const moved = () => {
  movedAt = performance.now();
};

/** Before `gesture` starts the audio: the click that ends this press must not take it for a choice to mute. */
const pressed = () => {
  waking = soundOn() && !started && !tried;
};

/** Every button clicks. It waits for the button's own answer to the click, which wins. */
function click(e: Event) {
  setTimeout(() => {
    waking = false;
    // a click, not any gesture: a finger that only scrolls does not let the audio start
    if (soundOn()) tried = true;
  });
  const button = e.target instanceof Element ? e.target.closest(CLICKABLE) : null;
  if (!button || button.matches(SWITCHES) || button.closest(GAME)) return;
  answered = false;
  setTimeout(() => {
    if (!answered) play("tick");
  });
}

/** The choice may also come from the game or from another tab: the site's audio follows it. */
onSoundChoice(() => {
  const on = soundOn();
  engine?.mute(!on);
  if (!on) {
    waiting = [];
    rest(200);
  }
  changed();
});

/** Call it from a click or a key: turning the sounds on is what starts the audio. */
export function setSound(on: boolean) {
  chooseSound(on);
  if (!on) return;
  gesture();
  play("on");
}

/**
 * For the sound buttons; returns the new choice. The first click on sounds chosen but not started yet
 * starts them. If the audio did not come (no support, no network), the next one can still mute.
 */
export function toggleSound(): boolean {
  const on = !soundOn() || waking || (!started && !tried);
  tried = true;
  setSound(on);
  return on;
}

/**
 * Follows the visitor's gestures, for who comes back with the sounds on. With `on`, this page also has
 * them on for who never chose. Returns the cleanup.
 */
export function armSound(on = false): () => void {
  byDefault = on;
  changed();
  if (soundOn()) load();
  const options = { capture: true, passive: true };
  const hidden = () => {
    if (document.hidden) rest(0);
  };
  moved();
  PRESSES.forEach((p) => window.addEventListener(p, pressed, options));
  GESTURES.forEach((g) => window.addEventListener(g, gesture, options));
  MOVES.forEach((m) => window.addEventListener(m, moved, options));
  CLICKS.forEach((c) => window.addEventListener(c, click, options));
  document.addEventListener("visibilitychange", hidden);
  return () => {
    byDefault = false;
    PRESSES.forEach((p) => window.removeEventListener(p, pressed, options));
    GESTURES.forEach((g) => window.removeEventListener(g, gesture, options));
    MOVES.forEach((m) => window.removeEventListener(m, moved, options));
    CLICKS.forEach((c) => window.removeEventListener(c, click, options));
    document.removeEventListener("visibilitychange", hidden);
  };
}

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  return () => void listeners.delete(onChange);
}

/** What the sound buttons show: on only while sounds do come out. */
export const useSound = () => useSyncExternalStore(subscribe, heard, () => false);
