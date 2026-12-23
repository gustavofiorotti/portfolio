// The clicks towards the secret, kept for the browser session.
const CLICKS_KEY = "bobby-clicks";

export function readClicks(): number {
  try {
    return Number(sessionStorage.getItem(CLICKS_KEY)) || 0;
  } catch {
    return 0;
  }
}
export function writeClicks(n: number) {
  try {
    sessionStorage.setItem(CLICKS_KEY, String(n));
  } catch {
    // private mode: the count lives only in memory for this visit
  }
}
