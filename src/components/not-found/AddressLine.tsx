import type { CSSProperties } from "react";

/** Only this many characters of the path are loose letters the 4 can knock; the line clamp hides the rest. */
export const LOOSE_LETTERS = 60;

/**
 * The typed address, big: "gus.poke.site" and the path. The start of the path is drawn letter by
 * letter so the falling 4 can knock some of them (`knocked`: index → [drop px, tilt deg]; the hook
 * finds them by .nf-letter); screen readers get the whole address from a hidden copy instead.
 */
export function AddressLine({ path, knocked }: { path: string; knocked: Record<number, readonly [number, number]> }) {
  const loose = [...path].slice(0, LOOSE_LETTERS);
  const rest = [...path].slice(LOOSE_LETTERS).join("");
  return (
    <p className="nf-path" data-knocked={Object.keys(knocked).length > 0}>
      <span className="sr-only">gus.poke.site{path}</span>
      <span aria-hidden="true">
        <span className="nf-host">gus.poke.site</span>
        {loose.map((ch, i) => {
          const k = knocked[i];
          // drops are given in px at the desktop size (28px); in em they shrink with the line
          const style = k ? ({ "--drop": `${(k[0] / 28).toFixed(3)}em`, "--tilt": `${k[1]}deg` } as CSSProperties) : undefined;
          return (
            <span key={i} className="nf-letter" data-knocked={k ? "true" : undefined} style={style}>
              {ch}
            </span>
          );
        })}
        {rest}
      </span>
    </p>
  );
}
