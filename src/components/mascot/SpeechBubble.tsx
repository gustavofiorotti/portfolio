"use client";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type MutableRefObject } from "react";
import { useTranslations } from "next-intl";
import type { Say } from "./MascotScene";
import type { Layout } from "./ViewRig";
import { placeBubble } from "./bubble-place";
import { MenuIcon } from "@/components/header/MenuIcon";
import { useNarrow } from "@/lib/narrow";
import { soundChosen } from "@/lib/sound";

const SHOW_MS = 2400;
const LONG_MS = SHOW_MS + 1200; // the invitation and the lines with the spinner
const CROSS_GAP_MS = 650; // click after click he still gets each line out before the next
const SAME_MS = 1500; // the same words again: the bubble starts over only when it is about to fade
const CALM_GAP_MS = 6000; // between chatty lines (idle, switch)
const REACT_GAP_MS = 900; // reactions (a poke, a stroke, a throw, his naps) can come quicker
// petting is a reaction too: "hehe" right after a poke must still show
const REACTIONS: Say[] = ["poke", "angry", "pet", "thrown", "landed", "held", "yawn", "doze", "jolt", "asleep", "wake"];
// "soothed" is the first happy stroke after the pokes: it answers at once, with the pet lines
// "thrown" replaces the "held" complaint at once, however quick the throw (the hand let go)
const URGENT: Say[] = ["hello", "angry", "eggDone", "wake", "soothed", "held", "thrown"]; // always replace what he was saying
const BULB_LEFT = 2; // px from his middle to the light bulb he holds on phones: the words stay on its left
const INVITE_KEY = "bobby-sound"; // the invitation to the sounds was already made on this visit
// lines an invitation can follow, a beat after they fade: he is home and in a good mood. After a
// poke none of them can: more clicks may come, and only the scene knows when he is over it ("calm")
const BEFORE_INVITE: Say[] = ["hello", "pet", "soothed", "landed", "switchOn", "switchOff"];
const INVITE_GAP_MS = 300;
const SPIN = "✻ "; // lines starting with it get Claude Code's spinner in front
const CROSS: Say[] = ["poke", "angry"]; // lines that belong to the angry face

/** Once per visit, across reloads and languages, and only to who never chose about the sounds. */
function takeInvite(): boolean {
  if (soundChosen()) return false;
  try {
    if (sessionStorage.getItem(INVITE_KEY)) return false;
    sessionStorage.setItem(INVITE_KEY, "1");
    return true;
  } catch {
    return false; // storage blocked: better never than at every page
  }
}

/** Wiped out by another line before it was over: it can be made again. */
function giveInviteBack() {
  try {
    sessionStorage.removeItem(INVITE_KEY);
  } catch {
    // storage blocked: it was never made
  }
}

type Line = { text: string; id: number; kind?: Say; long?: boolean; invite?: boolean };

export function useSpeech() {
  const t = useTranslations("bobby");
  const [line, setLine] = useState<Line | null>(null);
  const last = useRef(-Infinity);
  const turn = useRef<Record<string, number>>({});
  const cross = useRef(false); // poked, and not over it yet
  const invited = useRef(-Infinity); // when the invitation came on the screen
  const [open, setOpen] = useState(false); // the invitation can come once he is quiet

  const say = useCallback(
    (what: Say) => {
      if (what === "hush") {
        // the angry face is gone (petting): its bubble goes with it; anything else stays
        setLine((l) => (l?.kind && CROSS.includes(l.kind) ? null : l));
        return;
      }
      if (what === "calm") {
        cross.current = false;
        setOpen(true);
        return;
      }
      if (CROSS.includes(what)) {
        // even when the words below wait their turn
        cross.current = true;
        setOpen(false);
      }
      const now = performance.now();
      // blown up: nothing speaks over it
      if (what !== "eggDone" && now < (turn.current.done ?? 0)) return;
      if (what === "eggDone") turn.current.done = now + SHOW_MS;
      if (what === "angry" && now - (turn.current.angryAt ?? -Infinity) < CROSS_GAP_MS) return;
      if (what !== "invite" && !URGENT.includes(what) && now - last.current < (REACTIONS.includes(what) ? REACT_GAP_MS : CALM_GAP_MS)) return;
      // to turn the sounds on, right after his first words; interrupted, or with the tab hidden (it
      // would be wasted), it comes in place of his next idle line
      if ((what === "invite" || what === "idle") && document.visibilityState === "visible" && takeInvite()) {
        last.current = now;
        invited.current = now;
        setLine({ text: (t.raw("sound") as string[])[0], id: now, kind: what, long: true, invite: true });
        return;
      }
      if (what === "invite") return;
      last.current = now;
      if (now - invited.current < LONG_MS) giveInviteBack();
      invited.current = -Infinity;
      setOpen(BEFORE_INVITE.includes(what) && !cross.current);
      const key = what === "soothed" ? "pet" : what; // same words, only the timing differs
      const options = t.raw(key) as string[];
      // angry lines escalate in order (starting over once he has calmed down); the rest rotate
      if (what === "angry" && now - (turn.current.angryAt ?? 0) > 8000) turn.current.angry = 0;
      if (what === "angry") turn.current.angryAt = now;
      const i = turn.current[key] ?? 0;
      turn.current[key] = i + 1;
      const text = what === "angry" ? options[Math.min(i, options.length - 1)] : options[i % options.length];
      setLine((l) => (l?.kind === "angry" && l.text === text && now - l.id < SAME_MS ? l : { text, id: now, kind: what }));
    },
    [t],
  );

  useEffect(() => {
    if (!line) return;
    const timer = setTimeout(() => setLine(null), line.long || line.text.startsWith(SPIN) ? LONG_MS : SHOW_MS);
    return () => clearTimeout(timer);
  }, [line]);

  useEffect(() => {
    if (line || !open) return;
    const timer = setTimeout(() => {
      setOpen(false);
      say("invite");
    }, INVITE_GAP_MS);
    return () => clearTimeout(timer);
  }, [line, open, say]);

  return { line, say };
}

// Claude Code's "thinking" glyphs, back and forth
// ✳ alone is a green emoji on phones, wider than its place: \uFE0E asks for the plain glyph
const STAR = "✳\uFE0E";
const FRAMES = ["✻", "✽", "✻", "✶", STAR, "✢", "·", "✢", STAR, "✶"]; // starts on ✻: with less motion it stays there

function Spinner() {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(() => setI((n) => (n + 1) % FRAMES.length), 120);
    return () => clearInterval(id);
  }, []);
  return <span className="bobby-spin">{FRAMES[i]}</span>;
}

/**
 * Small, quiet speech bubble above Bobby. It follows his head (the scene writes the screen
 * point into layout every frame) and fades out by itself. Decorative: screen readers skip it, except
 * for the invitation to the sounds where they are inside the menu: it shows the menu's icon, and says it.
 */
export function SpeechBubble({ line, layout }: { line: Line | null; layout: MutableRefObject<Layout> }) {
  const el = useRef<HTMLDivElement>(null);
  const t = useTranslations("bobby");
  const narrow = useNarrow();
  // before the first paint: on a busy phone a later effect left it in the top left corner for a while
  useLayoutEffect(() => {
    if (!line) return;
    let raf = 0;
    // in the same corner as he is; not on phones, where it is inside the menu
    const found = document.querySelector(".sound-toggle");
    const sound = found?.getClientRects().length ? found : null;
    const follow = () => {
      const { headX, headY, phone } = layout.current;
      const b = el.current;
      if (b) {
        // kept on screen: along the edges, and under him at the top (bubble-place.ts)
        const vw = document.documentElement; // without the scrollbar, unlike innerWidth
        const { x, y } = placeBubble(phone ? headX + BULB_LEFT - b.offsetWidth / 2 : headX, headY, b.offsetWidth, b.offsetHeight, vw.clientWidth, vw.clientHeight, sound?.getBoundingClientRect());
        b.style.transform = `translate(${x}px, ${y}px)`;
      }
      raf = requestAnimationFrame(follow);
    };
    follow();
    return () => cancelAnimationFrame(raf);
  }, [line, layout]);
  if (!line) return null;
  const spin = line.text.startsWith(SPIN);
  const inMenu = line.invite && narrow;
  return (
    <div ref={el} className={`bobby-bubble ${spin || line.long ? "is-long" : ""}`} {...(inMenu ? { role: "status" } : { "aria-hidden": true })} key={line.id}>
      {spin ? (
        <>
          <Spinner /> {line.text.slice(SPIN.length)}
        </>
      ) : inMenu ? (
        t.rich("soundInMenu", {
          menu: (words) => (
            <>
              <MenuIcon size="1.3em" className="bobby-menu-icon" />
              <span className="sr-only">{words}</span>
            </>
          ),
        })
      ) : (
        line.text
      )}
    </div>
  );
}
