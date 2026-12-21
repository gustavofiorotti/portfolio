import type { CSSProperties } from "react";
import { KnockLine } from "./KnockLine";

/** Only this many characters of the path are loose letters the 4 can knock; the line clamp hides the rest. */
export const LOOSE_LETTERS = 60;
const HOST = "gus.poke.site";
/** Keys of the knockable letters (KnockLine): the address from 0, the message in each language after it. */
export const KEYS = { address: 0, message: { pt: 1000, en: 2000 } } as const;

/**
 * The address in parts that keep together: the host, then each "/segment". The line breaks only
 * before a "/", never inside a word (a part longer than the whole line still breaks inside it).
 */
export function addressParts(address: string): string[] {
  return address.split(/(?=\/)/).filter(Boolean);
}

/**
 * The typed address, big: "gus.poke.site" and the path, letter by letter (the start of the path)
 * so the falling 4 can knock the ones under it; screen readers get the whole address from a hidden
 * copy instead. On a phone its size follows its length, so a short one fits on one line.
 */
export function AddressLine({ path, knocked }: { path: string; knocked: Record<number, readonly [number, number]> }) {
  const loose = [...path].slice(0, LOOSE_LETTERS).join("");
  const rest = [...path].slice(LOOSE_LETTERS).join("");
  const hit = Object.keys(knocked).some((k) => Number(k) < KEYS.message.pt);
  const parts = addressParts(HOST + loose);
  // each part's first key: the letters before it
  const starts = parts.map((_, i) => KEYS.address + [...parts.slice(0, i).join("")].length);
  return (
    <p className="nf-path" data-knocked={hit} style={{ "--chars": [...HOST + path].length } as CSSProperties}>
      <span className="sr-only">{HOST + path}</span>
      <span aria-hidden="true">
        {parts.map((part, i) => (
          <span key={starts[i]} className={i === 0 ? "nf-part nf-host" : "nf-part"}>
            <KnockLine text={part} start={starts[i]} knocked={knocked} />
          </span>
        ))}
        {rest}
      </span>
    </p>
  );
}
