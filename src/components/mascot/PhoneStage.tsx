"use client";
/* eslint-disable react-hooks/immutability -- layout and anchor are shared refs, read by the scene's frame loop */
import { useLayoutEffect, useRef, type MutableRefObject, type ReactNode } from "react";
import { BobbyPad } from "./BobbyPad";
import { Bulb } from "./Bulb";
import { BOX, HOME } from "./phone";
import { PPU } from "./ppu";
import type { Throw } from "./throw";
import type { Anchor, Layout } from "./ViewRig";
import "./phone.css";

// over the 3D bulb: its middle, px right of his centre and above it
const BULB = { x: 25, y: 59, w: 50, h: 52 };

type Props = {
  layout: MutableRefObject<Layout>; anchor: MutableRefObject<Anchor>; th: MutableRefObject<Throw>;
  /** the 3D is on the screen: he and his bulb come in together */
  shown: boolean;
  /** there will be no 3D: the drawn bulb stands in for them. Never while the 3D is on its way */
  plain: boolean;
  still: boolean;
  tuck: boolean;
  dark: boolean;
  label: string;
  title: string;
  onPress: () => void;
  /** the 3D scene, when it is on */
  children: ReactNode;
};

/**
 * Bobby's place on a phone: one small box, fixed to the screen, with his canvas, the spot that takes
 * the touches on his body and the button over the light bulb. The box moves as one piece, so none of
 * them can part from the others.
 */
export function PhoneStage({ layout, anchor, th, shown, plain, still, tuck, dark, label, title, onPress, children }: Props) {
  const room = useRef<HTMLDivElement>(null);
  const home = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);

  // where home is, for the scene. Only a turn of the phone changes it, never the scroll or the
  // browser's bar; offsets ignore the slide under the footer, which a client rect would include
  useLayoutEffect(() => {
    const r = room.current!, L = layout.current;
    const measure = () => {
      L.phone = { box: box.current!, w: r.clientWidth, h: r.clientHeight };
      anchor.current = { x: home.current!.offsetLeft + 0.45 * PPU, y: home.current!.offsetTop - 0.3 * PPU };
    };
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(r);
    return () => {
      watch.disconnect();
      L.phone = undefined;
    };
  }, [layout, anchor]);

  return (
    <div ref={room} className="bobby-room">
      <div ref={home} className="bobby-home" data-tuck={tuck} style={{ right: `calc(${HOME.right}px + env(safe-area-inset-right))`, bottom: HOME.bottom }}>
        <div ref={box} className="bobby-box" data-shown={shown} style={{ width: BOX.w, height: BOX.h, left: -BOX.x, top: -BOX.y }}>
          <i className="bobby-ring" style={{ left: BOX.x, top: BOX.y }} />
          <div className="bobby-canvas" style={{ transformOrigin: `${BOX.x}px ${BOX.y}px` }} aria-hidden="true">{children}</div>
          <div style={{ position: "absolute", left: BOX.x, top: BOX.y }}>{shown && <BobbyPad th={th} layout={layout} still={still} />}</div>
          {(shown || plain) && <button
            type="button"
            className="bobby-bulb"
            style={{ left: BOX.x + BULB.x - BULB.w / 2, top: BOX.y - BULB.y - BULB.h / 2, width: BULB.w, height: BULB.h }}
            onClick={onPress}
            onKeyDown={(e) => e.repeat && (e.key === "Enter" || e.key === " ") && e.preventDefault()}
            aria-label={label}
            aria-pressed={dark}
            title={title}
          >
            {!shown && <Bulb lit={!dark} />}
          </button>}
        </div>
      </div>
    </div>
  );
}
