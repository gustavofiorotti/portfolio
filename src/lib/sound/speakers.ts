/**
 * A page under test makes no noise on the computer it runs on: a browser driven by a script, or any
 * other opened with ?mudo=1. Asked once, as the page loads, so a change of address does not bring the
 * sound back; and never stored, because it is not the visitor's choice (choice.ts).
 */
const silent = typeof window !== "undefined" && (navigator.webdriver === true || new URLSearchParams(location.search).get("mudo") === "1");

/** Where every sound of the page goes out. Under test they are all still made, and stop right here. */
export function speakers(ctx: BaseAudioContext): AudioNode {
  if (!silent) return ctx.destination;
  const shut = ctx.createGain();
  shut.gain.value = 0;
  shut.connect(ctx.destination);
  return shut;
}
