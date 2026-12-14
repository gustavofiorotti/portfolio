"use client";
import { useTranslations } from "next-intl";
import { counterValues } from "@/lib/projects";

const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
const ROLL = "transform 520ms cubic-bezier(0.34, 1.45, 0.64, 1)";

/** One digit as a column 0–9 seen through a one-line window, rolled to `value` (like the BRT clock). */
function RollingDigit({ value }: { value: number }) {
  return (
    <span className="inline-block h-[1.25em] overflow-hidden leading-[1.25em]">
      <span className="flex flex-col motion-reduce:!transition-none" style={{ transform: `translateY(${-value * 1.25}em)`, transition: ROLL }}>
        {DIGITS.map((d) => (
          <span key={d} className="h-[1.25em]">
            {d}
          </span>
        ))}
      </span>
    </span>
  );
}

/**
 * "05 projetos" / "02 de 05 projetos": the number rolls to the new count and "de 05" slides in
 * while filtering. Screen readers get the whole sentence from a polite live region instead.
 */
export function ProjectCounter({ shown, total, filtering }: { shown: number; total: number; filtering: boolean }) {
  const t = useTranslations("projects");
  const values = counterValues(shown, total);
  const number = filtering ? values.shown : values.total;
  const of = ` ${t("counterOf", values)}`;
  return (
    <span className="font-mono text-sm font-medium text-muted">
      <span className="sr-only" aria-live="polite">
        {filtering ? t("counterSome", values) : t("counterAll", values)}
      </span>
      <span aria-hidden="true" className="flex items-baseline whitespace-pre">
        {[...number].map((c, i) => (
          <RollingDigit key={i} value={Number(c)} />
        ))}
        <span
          className="inline-block overflow-hidden motion-reduce:!transition-none"
          style={{
            maxWidth: filtering ? `${of.length}ch` : 0,
            opacity: filtering ? 1 : 0,
            filter: filtering ? "blur(0)" : "blur(3px)",
            transition: "max-width 420ms cubic-bezier(0.2, 0.8, 0.2, 1), opacity 300ms ease, filter 300ms ease",
          }}
        >
          {of}
        </span>
        {` ${t("counterUnit")}`}
      </span>
    </span>
  );
}
