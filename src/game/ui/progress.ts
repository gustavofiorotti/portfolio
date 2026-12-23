/** How far this visitor got: the way is long, so closing the tab must not send anyone back to the start. */
export type Progress = { checkpoint: string; circuits: string[]; tokens: string[] };

const KEY = "gufi-game";

export function readProgress(): Progress | null {
  try {
    const p = JSON.parse(localStorage.getItem(KEY) ?? "null") as Partial<Progress> | null;
    if (!p || typeof p.checkpoint !== "string" || !Array.isArray(p.circuits) || !Array.isArray(p.tokens)) return null;
    return { checkpoint: p.checkpoint, circuits: p.circuits, tokens: p.tokens };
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
