import { KnockLine } from "./KnockLine";

/** Only this many characters of the path are loose letters the 4 can knock; the line clamp hides the rest. */
export const LOOSE_LETTERS = 60;
const HOST = "gus.poke.site";
/** Keys of the knockable letters (KnockLine): the address from 0, the message in each language after it. */
export const KEYS = { address: 0, message: { pt: 1000, en: 2000 } } as const;

/**
 * The typed address, big: "gus.poke.site" and the path, letter by letter (the start of the path)
 * so the falling 4 can knock the ones under it; screen readers get the whole address from a hidden
 * copy instead.
 */
export function AddressLine({ path, knocked }: { path: string; knocked: Record<number, readonly [number, number]> }) {
  const chars = [...path];
  const hit = Object.keys(knocked).some((k) => Number(k) < KEYS.message.pt);
  return (
    <p className="nf-path" data-knocked={hit}>
      <span className="sr-only">{HOST + path}</span>
      <span aria-hidden="true">
        <span className="nf-host">
          <KnockLine text={HOST} start={KEYS.address} knocked={knocked} />
        </span>
        <KnockLine text={chars.slice(0, LOOSE_LETTERS).join("")} start={KEYS.address + HOST.length} knocked={knocked} />
        {chars.slice(LOOSE_LETTERS).join("")}
      </span>
    </p>
  );
}
