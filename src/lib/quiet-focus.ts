// Focus given back to a control after something it opened closes (a dialog, a menu), shown the
// way that something was opened: with the ring when it came from the keyboard, without it when it
// came from a mouse, a tap or the back button.
//
// Browsers turn :focus-visible on for any key press, Esc included, so a visitor who clicked a
// button, then closed what it opened with Esc (or pressed Esc again on the button) got a ring
// nobody asked for. A quiet focus (data-quiet-focus, no ring in CSS) stays quiet until a key that
// moves the focus or acts on the control is pressed on it, or the focus leaves it.

/** Keys that mean "I am using the keyboard here": the ring comes back. Esc and modifiers do not. */
const WAKE_KEYS = new Set(["Tab", "Enter", " ", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Home", "End", "PageUp", "PageDown"]);

export type Modality = "pointer" | "keyboard";

const isModifier = (key: string) => key === "Shift" || key === "Control" || key === "Alt" || key === "Meta";

let last: Modality = "pointer";
// from the module's first load on the client, so the act that opens something is already known
if (typeof window !== "undefined") {
  addEventListener("pointerdown", () => (last = "pointer"), true);
  addEventListener("keydown", (e) => !isModifier(e.key) && (last = "keyboard"), true);
}

/** How the visitor last acted on the page: a pointer (mouse, touch, pen) or a key (⌘K counts). */
export function lastModality(): Modality {
  return last;
}

/**
 * Focuses `el` as the way back from something opened by `openedBy`: from the keyboard with the
 * ring, otherwise quietly (until a WAKE_KEYS key on it, or the focus leaves it).
 */
export function giveFocusBack(el: HTMLElement, openedBy: Modality) {
  const keyboard = openedBy === "keyboard";
  if (keyboard) {
    delete el.dataset.quietFocus;
  } else if (!("quietFocus" in el.dataset)) {
    el.dataset.quietFocus = "";
    const wake = (e: Event) => {
      if (e.type === "keydown" && !WAKE_KEYS.has((e as KeyboardEvent).key)) return;
      delete el.dataset.quietFocus;
      el.removeEventListener("keydown", wake);
      el.removeEventListener("blur", wake);
    };
    el.addEventListener("keydown", wake);
    el.addEventListener("blur", wake);
  }
  // Firefox gives the focus back by itself when a <dialog> closes, without a ring even after the
  // keyboard: blur first, then focus asking for the ring (focusVisible, where supported)
  if (keyboard && document.activeElement === el) el.blur();
  el.focus({ preventScroll: true, focusVisible: keyboard } as FocusOptions);
}
