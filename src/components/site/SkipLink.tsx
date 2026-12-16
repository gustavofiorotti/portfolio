/** id of the page's <main>, the skip link's target. */
export const MAIN_ID = "conteudo";

/** First stop of the Tab key: hidden until focused, it jumps over the header straight to the content. */
export function SkipLink({ label }: { label: string }) {
  return (
    <a
      href={`#${MAIN_ID}`}
      className="sr-only rounded-full bg-fg text-sm font-semibold text-bg focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[80] focus:px-4 focus:py-2 focus:outline-2 focus:outline-offset-2 focus:outline-fg"
    >
      {label}
    </a>
  );
}
