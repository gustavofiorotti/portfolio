import type { Input } from "../core/sim";
import type { Presses } from "./presses";

const KEYS: Record<string, keyof Input> = {
  ArrowLeft: "left", KeyA: "left",
  ArrowRight: "right", KeyD: "right",
  Space: "jump", ArrowUp: "jump", KeyW: "jump",
};

/** Writes the keyboard into `presses`; returns the cleanup. Losing focus releases every key. */
export function bindKeyboard(target: Window, presses: Presses): () => void {
  const down = new Set<string>();
  const sync = (key: keyof Input) => presses.set(key, [...down].some((code) => KEYS[code] === key));
  const onDown = (e: KeyboardEvent) => {
    if (!(e.code in KEYS) || e.metaKey || e.ctrlKey || e.altKey) return;
    // on a focused button the space bar is a click
    if (e.code === "Space" && e.target instanceof HTMLButtonElement) return;
    e.preventDefault(); // the page under the game must not scroll
    if (e.repeat || down.has(e.code)) return;
    down.add(e.code);
    presses.set(KEYS[e.code], true);
  };
  const onUp = (e: KeyboardEvent) => {
    if (down.delete(e.code)) sync(KEYS[e.code]);
  };
  const release = () => {
    down.clear();
    presses.release();
  };
  target.addEventListener("keydown", onDown);
  target.addEventListener("keyup", onUp);
  target.addEventListener("blur", release);
  return () => {
    release();
    target.removeEventListener("keydown", onDown);
    target.removeEventListener("keyup", onUp);
    target.removeEventListener("blur", release);
  };
}
