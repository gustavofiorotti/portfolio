import { afterEach, expect, it, vi } from "vitest";
import { holdPage } from "./hold-page";

afterEach(() => { document.body.innerHTML = ""; });

it("puts the page out of reach and gives it back as it was", () => {
  document.body.innerHTML = `<aside></aside><div><header></header><main inert></main><section id="game"><button></button></section></div>`;
  const $ = (s: string) => document.querySelector(s)!;
  const menu = vi.fn();
  document.body.addEventListener("keydown", menu);
  const release = holdPage($("#game") as HTMLElement);
  expect([$("aside"), $("header"), $("main")].every((el) => el.hasAttribute("inert"))).toBe(true);
  expect($("div").hasAttribute("inert") || $("#game").hasAttribute("inert") || $("button").hasAttribute("inert")).toBe(false);

  const press = (init: KeyboardEventInit) => $("button").dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, ...init }));
  press({ key: "k", metaKey: true });
  press({ key: "K", ctrlKey: true });
  expect(menu).not.toHaveBeenCalled();
  press({ key: "k" });
  expect(menu).toHaveBeenCalledTimes(1);

  release();
  expect($("aside").hasAttribute("inert") || $("header").hasAttribute("inert")).toBe(false);
  expect($("main").hasAttribute("inert")).toBe(true); // it was already
  press({ key: "k", metaKey: true });
  expect(menu).toHaveBeenCalledTimes(2);
  document.body.removeEventListener("keydown", menu);
});
