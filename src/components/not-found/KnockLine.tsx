import type { CSSProperties, ReactNode } from "react";

type Knocked = Record<number, readonly [number, number]>;

function Letter({ ch, k, keyNo }: { ch: string; k: readonly [number, number] | undefined; keyNo: number }) {
  const style = k ? ({ "--drop": `${(k[0] / 28).toFixed(3)}em`, "--tilt": `${k[1]}deg` } as CSSProperties) : undefined;
  return (
    <span className="nf-letter" data-key={keyNo} data-knocked={k ? "true" : undefined} style={style}>
      {ch}
    </span>
  );
}

/**
 * Text drawn letter by letter, so the falling 4 can knock some of them: letter i is keyed
 * `start + i` in `knocked` ([drop px at 28px text, tilt deg]); the hook finds them by .nf-letter and
 * data-key. Drops are in em, so they shrink with the text. With `words`, each word holds together
 * and the line breaks only at spaces (a path, without spaces, may break anywhere). Hide it from
 * screen readers and give them the text whole beside it.
 */
export function KnockLine({ text, start, knocked, words = false }: { text: string; start: number; knocked: Knocked; words?: boolean }) {
  const chars = [...text];
  if (!words) return chars.map((ch, i) => <Letter key={i} ch={ch} k={knocked[start + i]} keyNo={start + i} />);
  const out: ReactNode[] = [];
  let i = 0;
  for (const part of text.split(/( )/)) {
    const n = [...part].length;
    if (part === " ") out.push(" ");
    else if (n) {
      const from = i;
      out.push(
        <span key={from} className="nf-word">
          {[...part].map((ch, j) => (
            <Letter key={j} ch={ch} k={knocked[start + from + j]} keyNo={start + from + j} />
          ))}
        </span>,
      );
    }
    i += n;
  }
  return out;
}
