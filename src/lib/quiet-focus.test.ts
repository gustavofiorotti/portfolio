import { afterEach, describe, expect, it } from "vitest";
import { giveFocusBack, lastModality } from "./quiet-focus";

const button = () => {
  const el = document.createElement("button");
  document.body.append(el);
  return el;
};

describe("quiet-focus", () => {
  afterEach(() => (document.body.innerHTML = ""));

  it("tracks the last pointer or key, ignoring modifiers alone", () => {
    dispatchEvent(new Event("pointerdown"));
    expect(lastModality()).toBe("pointer");
    dispatchEvent(new KeyboardEvent("keydown", { key: "Meta" }));
    expect(lastModality()).toBe("pointer");
    dispatchEvent(new KeyboardEvent("keydown", { key: "k", metaKey: true }));
    expect(lastModality()).toBe("keyboard");
  });

  it("after a pointer the focus is quiet until Tab, Enter, Space or an arrow, never Esc", () => {
    const el = button();
    giveFocusBack(el, "pointer");
    expect(document.activeElement).toBe(el);
    expect(el.hasAttribute("data-quiet-focus")).toBe(true);
    el.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    el.dispatchEvent(new KeyboardEvent("keydown", { key: "Shift" }));
    expect(el.hasAttribute("data-quiet-focus")).toBe(true);
    el.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter" }));
    expect(el.hasAttribute("data-quiet-focus")).toBe(false);
  });

  it("leaving the control ends the quiet focus; from the keyboard there is none", () => {
    const el = button();
    giveFocusBack(el, "pointer");
    el.blur();
    expect(el.hasAttribute("data-quiet-focus")).toBe(false);
    giveFocusBack(el, "keyboard");
    expect(document.activeElement).toBe(el);
    expect(el.hasAttribute("data-quiet-focus")).toBe(false);
  });
});
