/**
 * The way back to the page, the opening's flight in reverse: the dark closes round the two of them,
 * he flies up to his place beside the site's name with the last light, and the page lights up under
 * him while Bobby hops back to his own. Seconds.
 */
export const CLOSE_S = 0.9;
/** Black: the game's floor is put back under him, and the camera cuts there. */
export const HOLD_S = 0.2;
export const FLY_S = 1.9;
export const LIT_S = 0.9;

/** `entering`: not home but from the start again, after the same dark: he falls in once more. */
export type Leaving = "closing" | "flying" | "lit" | "entering" | null;

/** Where the trip is, `s` seconds after it began, and how much of the flight is left (1 on the floor, 0 home). */
export function homeward(s: number): { stage: Exclude<Leaving, null | "entering">; left: number; over: boolean } {
  const flown = Math.max(0, s - CLOSE_S - HOLD_S);
  const left = Math.max(0, 1 - flown / FLY_S);
  return { stage: flown <= 0 ? "closing" : left > 0 ? "flying" : "lit", left, over: flown >= FLY_S + LIT_S };
}

/** Bobby is still on his way back: the whole canvas he is drawn in moves with him. */
export const hoppingHome = () => document.documentElement.dataset.home === "back";

/** Bobby hops back into the page as soon as he shows (opening.css): his scene may still have to load. */
export function hopHome() {
  const html = document.documentElement;
  html.dataset.home = "back";
  const done = (e?: AnimationEvent) => {
    if (e && e.animationName !== "game-hop-home") return;
    clearTimeout(late);
    document.removeEventListener("animationend", done);
    delete html.dataset.home;
  };
  const late = setTimeout(done, 8000);
  document.addEventListener("animationend", done);
}
