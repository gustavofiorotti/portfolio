import type { CSSProperties, Ref } from "react";

/**
 * The typed address, big: "gus.poke.site" and the path. The path is drawn letter by letter so the
 * falling 4 can knock some of them (`knocked`: index → [drop px, tilt deg]); screen readers get
 * the whole address from a hidden copy instead of the loose letters.
 */
export function AddressLine({ path, knocked, letterRef }: { path: string; knocked: Record<number, readonly [number, number]>; letterRef: (i: number) => Ref<HTMLSpanElement> }) {
  return (
    <p className="nf-path">
      <span className="sr-only">gus.poke.site{path}</span>
      <span aria-hidden="true">
        <span className="nf-host">gus.poke.site</span>
        {[...path].map((ch, i) => {
          const k = knocked[i];
          const style = k ? ({ "--drop": `${k[0]}px`, "--tilt": `${k[1]}deg` } as CSSProperties) : undefined;
          return (
            <span key={i} ref={letterRef(i)} className="nf-letter" data-knocked={k ? "true" : undefined} style={style}>
              {ch}
            </span>
          );
        })}
      </span>
    </p>
  );
}
