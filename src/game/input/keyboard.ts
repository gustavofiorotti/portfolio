import type { Input } from "../core/sim";

const KEYS: Record<string, keyof Input> = {
  ArrowLeft: "left", KeyA: "left",
  ArrowRight: "right", KeyD: "right",
  Space: "jump", ArrowUp: "jump", KeyW: "jump",
};

/** Writes the keyboard into `input`; returns the cleanup. Losing focus releases every key. */
export function bindKeyboard(target: Window, input: Input): () => void {
  const down = new Set<string>();
  const sync = () => {
    input.left = input.right = input.jump = false;
    down.forEach((code) => { input[KEYS[code]] = true; });
  };
  const onDown = (e: KeyboardEvent) => {
    if (!(e.code in KEYS) || e.metaKey || e.ctrlKey || e.altKey) return;
    e.preventDefault(); // the page under the game must not scroll
    down.add(e.code);
    sync();
  };
  const onUp = (e: KeyboardEvent) => {
    if (down.delete(e.code)) sync();
  };
  const release = () => {
    down.clear();
    sync();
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
