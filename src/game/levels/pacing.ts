import type { LevelData } from "../core/types";
import { ACTS } from "./journey/acts";
import { Pilot } from "./journey/pilot";
import { ROUTES } from "./journey/routes";
import { originsOf, type Stretch } from "./journey/stretch";

export type ActPace = {
  id: string;
  /** Its first screen: the number after `?jogo=`. */
  screen: number;
  theme: string;
  meters: number;
  seconds: number;
  jumps: number;
  /** Standing still, waiting for something. */
  waiting: number;
  /** The longest he goes without a jump, seconds. */
  dull: number;
  what: string[];
  /** What was never seen before this act. */
  fresh: string[];
  /** The earlier act it shares most with, and how much, 0..1. */
  like: { id: string; share: number } | null;
  /** Why it may feel like more of the same. Empty: nothing found. */
  flags: string[];
};
export type Pace = { acts: ActPace[]; seconds: number; /** Seconds between one new thing and the next, at worst. */ drought: number; droughtFrom: string; uses: Record<string, number>; longestTheme: { theme: string; seconds: number } };

/** What the player has to deal with, in the words of the report, and how it is told in the level. */
const WHAT: [string, (s: Stretch) => boolean][] = [
  ["caixa", (s) => !!s.boxes?.length],
  ["tábua que cai", (s) => !!s.crumbles?.some((c) => c.look !== "glass")],
  ["vidro que quebra", (s) => !!s.crumbles?.some((c) => c.look === "glass")],
  ["faísca baixa", (s) => !!s.hazards?.some((h) => h.period === undefined)],
  ["cortina de faíscas", (s) => !!s.hazards?.some((h) => h.period !== undefined)],
  ["placa", (s) => !!s.plates?.some((p) => !p.holds)],
  ["placa com tempo", (s) => !!s.plates?.some((p) => p.holds)],
  ["porta", (s) => !!s.doors?.length],
  ["vento", (s) => !!s.fans?.length],
  ["elevador", (s) => !!s.lifts?.length],
  ["rolo", (s) => !!s.rollers?.length],
  ["interruptor", (s) => !!s.switches?.length],
  ["perseguição", (s) => !!s.chases?.length],
  ["dock que cresce", (s) => !!s.docks?.length],
  ["vidro grosso", (s) => !!s.crumbles?.some((c) => c.thick)],
  ["tubo de neon", (s) => !!s.tubes?.length],
  ["ícone que muda", (s) => !!s.morphs?.length],
];

/** From these on, an act is worth another look. They are a rule of thumb, not a measure of fun. */
const SAME = 0.6, WAITS = 0.35, DULL = 14;

const share = (a: string[], b: string[]) => a.filter((k) => b.includes(k)).length / new Set([...a, ...b]).size;

/** Plays the whole way without a mistake, act by act, and says where it repeats itself or goes quiet. */
export function paceOf(level: LevelData): Pace {
  const origins = originsOf(ACTS);
  const seen = new Set<string>();
  const acts: ActPace[] = [];
  let clock = 0, lastNew = 0, drought = 0, droughtFrom = "";
  let run = { theme: "", seconds: 0 }, longestTheme = run;
  for (const [i, act] of ACTS.entries()) {
    const { id, theme } = act.section;
    const screen = level.checkpoints.findIndex((c) => c.id === act.checkpoints?.[0]?.id);
    // the last one is the end itself: there is nothing left to play
    if (screen < 0) continue;
    const p = Object.assign(new Pilot(level, screen), { origin: origins[i].x, base: origins[i].y });
    const from = p.time;
    let waiting = 0, dull = 0, since = from, jumps = 0;
    p.watch = () => {
      const g = p.sim.view.gufi;
      if (g.grounded && Math.abs(g.vx) < 0.1 && !g.pushing) waiting += 1 / 60;
      if (p.jumps !== jumps) [jumps, since] = [p.jumps, p.time];
      dull = Math.max(dull, p.time - since);
    };
    ROUTES[id](p);
    const seconds = p.time - from;
    const what = WHAT.filter(([, has]) => has(act)).map(([name]) => name);
    const fresh = what.filter((w) => !seen.has(w));
    if (fresh.length) lastNew = clock;
    fresh.forEach((w) => seen.add(w));
    clock += seconds;
    if (clock - lastNew > drought) [drought, droughtFrom] = [clock - lastNew, id];
    const like = acts.filter((a) => a.what.length).map((a) => ({ id: a.id, share: share(what, a.what) })).sort((a, b) => b.share - a.share)[0] ?? null;
    const flags = [
      ...(!fresh.length && what.length && like && like.share >= SAME ? [`mesmas peças de ${like.id}`] : []),
      ...(waiting / seconds > WAITS ? [`${Math.round((waiting / seconds) * 100)}% do tempo parado`] : []),
      ...(dull > DULL ? [`${Math.round(dull)} s seguidos sem pular`] : []),
    ];
    acts.push({ id, screen, theme, meters: act.width, seconds, jumps: p.jumps, waiting, dull, what, fresh, like, flags });
    run = run.theme === theme ? { theme, seconds: run.seconds + seconds } : { theme, seconds };
    if (run.seconds > longestTheme.seconds) longestTheme = run;
  }
  const uses = Object.fromEntries(WHAT.map(([name]) => [name, acts.filter((a) => a.what.includes(name)).length] as const).filter(([, n]) => n).sort((a, b) => b[1] - a[1]));
  return { acts, seconds: clock, drought, droughtFrom, uses, longestTheme };
}

const clockOf = (s: number) => `${Math.floor(s / 60)} min ${String(Math.round(s % 60)).padStart(2, "0")} s`;
const sum = (p: Pace, of: (a: ActPace) => number) => p.acts.reduce((n, a) => n + of(a), 0);

/** The report, for people. With `before`, what changed comes first. */
export function reportOf(now: Pace, before?: Pace): string {
  const rows: [string, (p: Pace) => string][] = [
    ["Duração sem errar", (p) => clockOf(p.seconds)],
    ["Pulos", (p) => String(sum(p, (a) => a.jumps))],
    ["Tempo parado, esperando", (p) => `${Math.round(sum(p, (a) => a.waiting))} s`],
    ["Peças de jogo diferentes", (p) => String(Object.keys(p.uses).length)],
    ["Peça mais repetida", (p) => `${Object.keys(p.uses)[0]}, em ${Object.values(p.uses)[0]} trechos`],
    ["Maior tempo sem novidade", (p) => clockOf(p.drought)],
    ["Maior tempo no mesmo cenário", (p) => clockOf(p.longestTheme.seconds)],
    ["Trechos com alerta", (p) => `${p.acts.filter((a) => a.flags.length).length} de ${p.acts.length}`],
  ];
  const head = before ? ["| | Antes | Agora |", "|---|---|---|", ...rows.map(([n, f]) => `| ${n} | ${f(before)} | ${f(now)} |`)] : ["| | Agora |", "|---|---|", ...rows.map(([n, f]) => `| ${n} | ${f(now)} |`)];
  const names = [...new Set([...Object.keys(now.uses), ...Object.keys(before?.uses ?? {})])];
  return [
    "# Relatório de repetição do jogo", "",
    "Medido com o piloto automático, que joga sem errar. Aponta onde olhar; não mede diversão.", "",
    ...head, "",
    "## Trechos", "",
    "| Tela | Trecho | Tempo | Pulos | Parado | Peças | Novidade | Alerta |", "|---|---|---|---|---|---|---|---|",
    ...now.acts.map((a) => `| ${a.screen} | ${a.id} | ${Math.round(a.seconds)} s | ${a.jumps} | ${Math.round(a.waiting)} s | ${a.what.join(", ") || "nenhuma"} | ${a.fresh.join(", ") || "-"} | ${a.flags.join("; ") || "-"} |`), "",
    "## Em quantos trechos cada peça aparece", "",
    before ? "| Peça | Antes | Agora |" : "| Peça | Agora |", before ? "|---|---|---|" : "|---|---|",
    ...names.map((n) => (before ? `| ${n} | ${before.uses[n] ?? 0} | ${now.uses[n] ?? 0} |` : `| ${n} | ${now.uses[n]} |`)), "",
  ].join("\n");
}
