import type { FocusEvent, RefObject } from "react";
import type { useSwitchDrag } from "./useSwitchDrag";
import type { Mood } from "./useBobbySlam";

type Props = {
  faceBox: RefObject<HTMLDivElement | null>;
  switchBox: RefObject<HTMLDivElement | null>;
  bobbyBox: RefObject<HTMLDivElement | null>;
  hand: RefObject<HTMLSpanElement | null>;
  mood: Mood;
  lean: boolean;
  /** His hand is out at the switch. */
  away: boolean;
  squint: boolean;
  blink: boolean;
  lit: boolean;
  label: string;
  /** The switch's click and lever drag (useSwitchDrag). */
  handlers: ReturnType<typeof useSwitchDrag>;
  onFocus: (e: FocusEvent<HTMLButtonElement>) => void;
  onBlur: () => void;
};

/** The switch's lit band (switch.css: the raised half's red line, 20% in from each side, 18% from its edge). */
export function switchBand(switchBox: HTMLElement | null, lit: boolean): DOMRect | null {
  // the rocker's raised half: the light's state, or where a drag has pushed it (useSwitchDrag)
  const on = switchBox?.querySelector<HTMLElement>(".mascot-rocker")?.dataset.on;
  const up = on ? on === "false" : lit;
  const half = switchBox?.querySelector(up ? ".mascot-half-top" : ".mascot-half-bottom");
  if (!half) return null;
  const r = half.getBoundingClientRect();
  const y = up ? r.top + r.height * 0.18 : r.bottom - r.height * 0.18 - 2;
  return new DOMRect(r.left + r.width * 0.2, y, r.width * 0.6, 2);
}

/**
 * Bobby in his corner (the same plush as on the home page: bobby-home.webp, its right hand a picture
 * of its own so it can travel to the switch) and his wall switch. Under the dark: the flashlight, or
 * keyboard focus on the switch, is the only way to see him.
 */
export function BobbyCorner({ faceBox, switchBox, bobbyBox, hand, mood, lean, away, squint, blink, lit, label, handlers, onFocus, onBlur }: Props) {
  return (
    <div className="nf-corner">
      <div ref={bobbyBox} className="nf-bobby" data-mood={mood} data-lean={lean} data-away={away} data-squint={squint && !lit} data-blink={blink} aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element -- static export, images are unoptimized */}
        <img src="/not-found/bobby-home.webp" alt="" width={720} height={720} draggable={false} />
        {/* where the flashlight makes him squint */}
        <div ref={faceBox} className="nf-face" />
        <span className="nf-eye nf-eye-l" />
        <span className="nf-eye nf-eye-r" />
      </div>
      <div ref={switchBox} className="nf-switch-slot">
        <button type="button" className="mascot-switch is-plain" {...handlers} onFocus={onFocus} onBlur={onBlur} aria-pressed={lit} aria-label={label}>
          <span className="mascot-well">
            <span className="mascot-rocker" data-on={!lit}>
              <span className="mascot-half mascot-half-top" />
              <span className="mascot-half mascot-half-bottom" />
            </span>
          </span>
        </button>
      </div>
      {/* his right hand, so it can travel to the switch */}
      <span ref={hand} className="nf-hand" aria-hidden="true" />
    </div>
  );
}
