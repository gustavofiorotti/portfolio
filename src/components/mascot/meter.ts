// The numbers behind ?debug=1 (BobbyMeter.tsx), on local and preview builds only: how many frames a
// second the page and Bobby get, split by what is going on, and what went wrong on the way.

/** next.config.ts leaves it empty on the production site: no panel and no counting there. */
export const METER = Boolean(process.env.BOBBY_METER);

export type Doing = "parado" | "tocado" | "rolando" | "arremesso";
export const DOING: Doing[] = ["parado", "tocado", "rolando", "arremesso"];

type Pace = { ms: number; n: number; worst: number; late: number };
const LATE_MS = 34; // a frame of the page over this is one the eye can catch
const GAP_MS = 1000; // longer than this is a hidden tab or a nap, not a slow frame

const pace = (): Pace => ({ ms: 0, n: 0, worst: 0, late: 0 });
export const createMeter = () => ({
  page: Object.fromEntries(DOING.map((d) => [d, pace()])) as Record<Doing, Pace>,
  bobby: Object.fromEntries(DOING.map((d) => [d, pace()])) as Record<Doing, Pace>,
  /** out: too slow, off for the visit; lost: the system took the 3D back; back: he returned */
  events: { out: 0, lost: 0, back: 0, canvas: 0, screen: 0 },
  scrolledAt: -Infinity,
  /** what the last frame of his was doing, and his canvas */
  doing: "parado" as Doing,
  canvas: "",
});
export type Meter = ReturnType<typeof createMeter>;

export function count(p: Pace, ms: number) {
  if (ms > GAP_MS) return;
  p.ms += ms;
  p.n += 1;
  p.worst = Math.max(p.worst, ms);
  if (ms > LATE_MS) p.late += 1;
}
export const fps = (p: Pace) => (p.ms ? Math.round((p.n * 1000) / p.ms) : null);

/** The table as text, for the panel and its copy button. */
export function report(m: Meter): string {
  const cell = (v: number | null, unit = "") => (v === null ? "-" : `${Math.round(v)}${unit}`).padStart(6);
  const rows = DOING.map((d) => {
    const p = m.page[d], b = m.bobby[d];
    return `${d.padEnd(10)}${cell(fps(p))}${cell(fps(b))}${cell(p.n ? p.worst : null, "ms")}${cell(p.n ? (100 * p.late) / p.n : null, "%")}`;
  });
  const e = m.events;
  return [
    `${"fps".padEnd(10)}${"página".padStart(6)}${"bobby".padStart(6)}${"pior".padStart(6)}${">34ms".padStart(6)}`,
    ...rows,
    m.canvas || "sem 3D na tela",
    `saiu ${e.out} · 3D perdido ${e.lost} · voltou ${e.back}`,
    `canvas mudou ${e.canvas}x · tela mudou ${e.screen}x`,
  ].join("\n");
}

/** The one in use. It is here even when off, so callers need no check of their own. */
export const meter = { now: createMeter() };
export const note = (what: keyof Meter["events"]) => void (meter.now.events[what] += 1);
