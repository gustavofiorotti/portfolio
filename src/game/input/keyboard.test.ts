import { afterEach, describe, expect, it } from "vitest";
import { NO_INPUT } from "../core/sim";
import { bindKeyboard } from "./keyboard";

const send = (type: string, code: string, init: KeyboardEventInit = {}) => {
  const e = new KeyboardEvent(type, { code, cancelable: true, ...init });
  window.dispatchEvent(e);
  return e;
};

describe("bindKeyboard", () => {
  let off = () => {};
  afterEach(() => off());

  it("keeps a direction while any of its keys is down", () => {
    const input = { ...NO_INPUT };
    off = bindKeyboard(window, input);
    send("keydown", "ArrowRight");
    send("keydown", "KeyD");
    send("keyup", "KeyD");
    expect(input.right).toBe(true);
    send("keyup", "ArrowRight");
    expect(input.right).toBe(false);
  });

  it("stops the page from scrolling, but leaves shortcuts alone", () => {
    off = bindKeyboard(window, { ...NO_INPUT });
    expect(send("keydown", "Space").defaultPrevented).toBe(true);
    expect(send("keydown", "KeyA", { metaKey: true }).defaultPrevented).toBe(false);
  });

  it("releases everything when the window loses focus", () => {
    const input = { ...NO_INPUT };
    off = bindKeyboard(window, input);
    send("keydown", "Space");
    window.dispatchEvent(new Event("blur"));
    expect(input).toEqual(NO_INPUT);
  });
});
