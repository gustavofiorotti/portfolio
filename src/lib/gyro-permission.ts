/**
 * Access to the phone's orientation. Android hands it out freely; iOS (13+) only after
 * DeviceOrientationEvent.requestPermission() is called inside a user gesture. The request is
 * shared by every card: the first tap asks once and all of them start following the phone.
 */

export type GyroAccess = "free" | "ask" | "granted" | "denied" | "none";

type DOEWithPermission = { requestPermission?: () => Promise<"granted" | "denied" | "default"> };

let access: GyroAccess | null = null;
let pending: Promise<boolean> | null = null;
const waiting = new Set<() => void>();

function detect(): GyroAccess {
  if (typeof window === "undefined" || typeof DeviceOrientationEvent === "undefined") return "none";
  const DOE = DeviceOrientationEvent as unknown as DOEWithPermission;
  return typeof DOE.requestPermission === "function" ? "ask" : "free";
}

/** Current state, detected on first use. */
export function gyroAccess(): GyroAccess {
  if (access === null) access = detect();
  return access;
}

/** Whether `deviceorientation` events can be listened to right now. */
export function canListenToGyro(): boolean {
  const a = gyroAccess();
  return a === "free" || a === "granted";
}

/**
 * Ask for the permission (iOS). Must be called synchronously from a tap/click handler: the
 * browser only shows the prompt inside a user gesture. Answered once, later calls share the answer;
 * refused by Safari for not coming from a gesture (NotAllowedError), nobody has seen the prompt, and
 * the next call asks again. Resolves whether the gyroscope can be used.
 */
export function requestGyro(): Promise<boolean> {
  const a = gyroAccess();
  if (a !== "ask") return Promise.resolve(canListenToGyro());
  if (pending) return pending;
  const DOE = DeviceOrientationEvent as unknown as DOEWithPermission;
  pending = DOE.requestPermission!()
    .then((r) => r === "granted")
    .catch((e: unknown) => (e as Error | undefined)?.name === "NotAllowedError" ? null : false)
    .then((ok) => {
      if (ok === null) {
        pending = null;
        return false;
      }
      access = ok ? "granted" : "denied";
      if (ok) for (const fn of waiting) fn();
      waiting.clear();
      return ok;
    });
  return pending;
}

/** Runs `fn` when the permission is granted (by a tap among the projects). Returns an unsubscribe. */
export function onGyroGranted(fn: () => void): () => void {
  waiting.add(fn);
  return () => waiting.delete(fn);
}

let armedOn: Element | null = null;

/**
 * iOS: ask on a tap among the projects, whose cards are what follows the phone (anywhere else, as over
 * the CV, the prompt comes out of nowhere), but not on a link or button: the cards are links from edge
 * to edge, and their tap opens a new tab, which the prompt must not race. A click, not touchend: the
 * end of a scroll is no gesture for Safari. On the section itself: iOS may not send the document a
 * click on plain text. Safe to call many times: one listener, gone once answered.
 */
export function armGyroOnTap(): void {
  const projects = document.getElementById("projetos");
  if (!projects || armedOn === projects || gyroAccess() !== "ask") return;
  armedOn = projects;
  const onTap = async (e: Event) => {
    if (e.target instanceof Element && e.target.closest("a, button")) return;
    await requestGyro();
    if (gyroAccess() !== "ask") projects.removeEventListener("click", onTap);
  };
  projects.addEventListener("click", onTap);
}

/** Tests only: forget the detected state. */
export function resetGyroAccess(): void {
  access = null;
  pending = null;
  armedOn = null;
  waiting.clear();
}
