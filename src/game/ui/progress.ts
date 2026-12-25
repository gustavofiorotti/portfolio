/** How far this visitor got: the way is long, so closing the tab must not send anyone back to the start. */
export type Progress = { checkpoint: string; circuits: string[]; tokens: string[] };

const KEY = "gufi-game";

/**
 * Places that were rebuilt, by the name a visit may still remember, and what stands there now: the
 * same number of screens into the game. Whoever renames or removes a checkpoint or a token adds it here.
 */
export const MOVED: { checkpoints: Record<string, string>; tokens: Record<string, string> } = {
  checkpoints: {
    "gust-up": "menu-first",
    "gust-box": "plus",
    "past-heave": "menu-shuts",
    ducts: "glass",
    columns: "glass-over",
    lift: "glass-box",
    "lift-sent": "glass-low",
    breath: "glass-out",
    "past-ducts": "past-glass",
    "gust-last": "neon",
    "past-gusts": "neon-arrow",
  },
  tokens: { "t-past-stop": "t-under-glass", "t-breath": "t-past-roof" },
};
const now = (moved: Record<string, string>, id: string) => (Object.hasOwn(moved, id) ? moved[id] : id);

export function readProgress(): Progress | null {
  try {
    const p = JSON.parse(localStorage.getItem(KEY) ?? "null") as Partial<Progress> | null;
    if (!p || typeof p.checkpoint !== "string" || !Array.isArray(p.circuits) || !Array.isArray(p.tokens)) return null;
    return { checkpoint: now(MOVED.checkpoints, p.checkpoint), circuits: p.circuits, tokens: p.tokens.map((t) => now(MOVED.tokens, t)) };
  } catch {
    return null; // private mode, or something else wrote there
  }
}

export function writeProgress(p: Progress | null) {
  try {
    if (p) localStorage.setItem(KEY, JSON.stringify(p));
    else localStorage.removeItem(KEY);
  } catch {
    // private mode: only this visit remembers
  }
}
