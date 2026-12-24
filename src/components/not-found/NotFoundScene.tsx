"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type FocusEvent, type MouseEvent, type PointerEvent } from "react";
import pt from "@/messages/pt.json";
import en from "@/messages/en.json";
import { BrandLogo } from "@/components/header/BrandLogo";
import { AddressLine, KEYS } from "./AddressLine";
import { BobbyCorner, switchBand } from "./BobbyCorner";
import { lying } from "./bobby-slam";
import { KnockLine } from "./KnockLine";
import { SoundButton } from "./SoundButton";
import type { Box } from "./landing";
import { localeFromPath, notFoundTitle } from "./locale";
import { PHONE_MAX, useRoom } from "./room/useRoom";
import { useBobbySlam } from "./useBobbySlam";
import { boxIn, noSubscribe, onTheFloor, useMedia } from "./scene-utils";
import { useDarkRoom } from "./useDarkRoom";
import { useLedFlicker } from "./useLedFlicker";
import { useSnore } from "./useSnore";
import { play } from "@/lib/sound";
import { useSwitchDrag } from "./useSwitchDrag";
import "@/components/mascot/switch.css";
import { ButtonLight } from "@/components/ui/ButtonLight";
import "./not-found.css";
import "./landscape.css";

const TEXT = { pt: pt.notFound, en: en.notFound };
const HOME = { pt: "/", en: "/en" };

/** Both languages are in the HTML; CSS shows the one <html data-locale> asks for (locale.ts). */
function Both({ k }: { k: "title" | "message" }) {
  return (
    <>
      <span data-l="pt">{TEXT.pt[k]}</span>
      <span data-l="en" lang="en">{TEXT.en[k]}</span>
    </>
  );
}

/**
 * The 404: Bobby's room, in the dark. Bobby turned the light off; of the room only his switch's LED
 * shows, and a faulty LED "404" lights the text. Holding a button or a finger down is a flashlight
 * (room/: the 3D room, loaded after the page). The visitor can turn the room light on: the room is
 * white and the text turns to dark ink. Bobby, angry, turns it off again (bobby-slam.ts); the second
 * time he slams it so hard the last 4 falls, knocking the letters under it and the home button.
 */
export function NotFoundScene() {
  const path = useSyncExternalStore(noSubscribe, () => window.location.pathname, () => "");
  const locale = path ? localeFromPath(path) : "pt";
  const reduce = useMedia("(prefers-reduced-motion: reduce)");
  const phone = useMedia(`(max-width: ${PHONE_MAX}px)`);
  const [squint, setSquint] = useState(false);

  const root = useRef<HTMLDivElement>(null);
  const glHost = useRef<HTMLDivElement>(null);
  const frontHost = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLElement>(null);
  const led = useRef<HTMLDivElement>(null);
  const switchBox = useRef<HTMLDivElement>(null);
  const faceBox = useRef<HTMLDivElement>(null);
  const bobbyBox = useRef<HTMLDivElement>(null);
  const hand = useRef<HTMLSpanElement>(null);
  const four = useRef<HTMLSpanElement>(null);
  const home = useRef<HTMLDivElement>(null);
  const litRef = useRef(false);

  const measure = useCallback(() => {
    const page = root.current;
    // the text block: from the 404's top to the home button's bottom
    const text = page && boxIn(page, content.current, led.current, home.current);
    const bobby = page && boxIn(page, bobbyBox.current);
    return text && bobby ? { text, bobby } : null;
  }, []);
  const onRoom = useRef(() => {});
  const roomRef = useRoom({ root, host: glHost, frontHost, measure, label: TEXT[locale].bag, onMount: () => onRoom.current() });
  const band = useCallback(() => switchBand(switchBox.current, litRef.current), []);
  const { canvas, aim, setBeam, setDark, lightUp, wake } = useDarkRoom({ root, band, faceBox, room: roomRef, reduce, phone, onFace: setSquint });

  // what the fallen 4 must not cover: Bobby, his switch, and the room's things on the floor
  const avoid = useRef<() => Box[]>(() => []);
  const slamRefs = useMemo(() => ({ root, switchBox, hand, four, home, avoid }), []);
  const { lit, mood, lean, away, fallen, knocked, tilt, press, release, isBusy, isLit, layAgain } = useBobbySlam(slamRefs, { reduce, setDark, lightUp });
  // the switch: a click, or its rocker pushed up like a real lever
  const switchDrag = useSwitchDrag({ switchBox, isLit, reduce, press, release, isBusy, wake });
  useEffect(() => {
    litRef.current = lit;
    onRoom.current = () => {
      wake();
      layAgain();
    };
    avoid.current = () => {
      return onTheFloor(root.current, [bobbyBox.current, switchBox.current], roomRef.current?.boxes());
    };
  }, [lit, wake, layAgain, roomRef]);
  // the flashlight: on while a button or a finger is held down (not on a link or the switch), or
  // while the switch has keyboard focus. Each pointer holding it counts: lifting a second finger
  // keeps it on for the first
  const held = useRef(new Set<number>());
  const focusLight = useRef(false);
  const beamOn = useCallback(() => held.current.size > 0 || focusLight.current, []);
  const wasOn = useRef(false);
  const stir = useSnore(lit, beamOn);
  const beam = () => {
    const on = beamOn();
    setBeam(on);
    if (on === wasOn.current) return;
    wasOn.current = on;
    // with the room lit there is no beam to see, nor to hear
    if (on && !litRef.current) play("flash");
    stir();
  };
  const blink = useLedFlicker(root, { lit, reduce, fallen });
  const onMove = (e: PointerEvent) => aim(e.clientX, e.clientY, held.current.size === 0);
  const onDown = (e: PointerEvent) => {
    aim(e.clientX, e.clientY, true);
    if ((e.target as Element).closest?.("a, button")) return;
    held.current.add(e.pointerId);
    beam();
  };
  const onUp = (e: PointerEvent) => {
    held.current.delete(e.pointerId);
    beam();
  };
  const onLeave = (e: PointerEvent) => {
    // a mouse leaving the page lets go; a finger leaving the edge ends with pointerup/cancel anyway
    if (e.pointerType === "mouse") onUp(e);
  };
  const onSwitchBlur = () => {
    focusLight.current = false;
    beam();
  };
  // a long press on a phone would open the context menu instead of holding the light
  const noMenu = (e: MouseEvent) => {
    if (held.current.size > 0) e.preventDefault();
  };
  // keyboard focus on the switch shines the light on it and on Bobby beside it
  const onSwitchFocus = (e: FocusEvent<HTMLButtonElement>) => {
    let keyboard = true;
    try {
      keyboard = e.currentTarget.matches(":focus-visible");
    } catch {}
    if (!keyboard) return;
    const r = e.currentTarget.getBoundingClientRect();
    aim(r.left + r.width / 2 - (phone ? 60 : 90), r.top + r.height / 2, true);
    focusLight.current = true;
    beam();
  };

  return (
    <div
      ref={root}
      className="nf-root"
      data-lit={lit}
      data-tilt={tilt}
      onPointerMove={onMove}
      onPointerDown={onDown}
      onPointerUp={onUp}
      onPointerCancel={onUp}
      onPointerLeave={onLeave}
      onContextMenu={noMenu}
    >
      <title>{notFoundTitle(TEXT[locale].title)}</title>
      <div ref={glHost} className="nf-gl-host" aria-hidden="true" />
      <canvas ref={canvas} className="nf-dark" aria-hidden="true" />

      <a className="nf-brand" href={HOME[locale]} aria-label={TEXT[locale].brand}>
        <BrandLogo />
        <span>gus.poke.site</span>
      </a>
      <SoundButton text={TEXT[locale]} />

      <main ref={content} className="nf-content">
        <div ref={led} className="nf-led" role="img" aria-label="404">
          {["4", "0", "4"].map((glyph, i) => (
            <span
              key={i}
              ref={i === 2 ? four : undefined}
              className="nf-digit"
              data-digit={i}
              aria-hidden="true"
              style={i === 2 && fallen ? { transform: lying(fallen) } : undefined}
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
        <AddressLine path={path} knocked={knocked} />
        <p className="nf-message">
          <span className="sr-only">
            <Both k="message" />
          </span>
          {/* drawn letter by letter, so the fallen 4 can knock the ones under it */}
          <span aria-hidden="true">
            <span data-l="pt">
              <KnockLine text={TEXT.pt.message} start={KEYS.message.pt} knocked={knocked} words />
            </span>
            <span data-l="en" lang="en">
              <KnockLine text={TEXT.en.message} start={KEYS.message.en} knocked={knocked} words />
            </span>
          </span>
        </p>
        <div ref={home} className="nf-actions">
          <a className="nf-home" data-l="pt" href={HOME.pt}>
            <ButtonLight />
            {TEXT.pt.home}
          </a>
          <a className="nf-home" data-l="en" href={HOME.en} lang="en">
            <ButtonLight />
            {TEXT.en.home}
          </a>
        </div>
      </main>

      <BobbyCorner
        faceBox={faceBox}
        switchBox={switchBox}
        bobbyBox={bobbyBox}
        hand={hand}
        mood={mood}
        lean={lean}
        away={away}
        squint={squint}
        blink={blink}
        lit={lit}
        label={TEXT[locale].lightSwitch}
        handlers={switchDrag}
        onFocus={onSwitchFocus}
        onBlur={onSwitchBlur}
      />
      <div ref={frontHost} className="nf-gl-host nf-front-host" aria-hidden="true" />
    </div>
  );
}
