import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { holdPage } from "./hold-page";

beforeEach(() => void vi.useFakeTimers());
afterEach(() => {
  vi.runAllTimers(); // what stays listening for a moment after leaving
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.body.innerHTML = "";
});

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

it("undoes the sideways scroll Safari leaves when the viewport changes, also right after leaving", () => {
  document.body.innerHTML = `<section id="game"></section>`;
  const scrollTo = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
  vi.stubGlobal("scrollX", -62);
  const resize = () => window.dispatchEvent(new Event("resize"));
  const release = holdPage(document.querySelector("#game")!);
  resize();
  expect(scrollTo).toHaveBeenCalledWith(expect.objectContaining({ left: 0 }));
  release();
  resize();
  expect(scrollTo).toHaveBeenCalledTimes(2);
  vi.advanceTimersByTime(1600);
  scrollTo.mockClear();
  resize();
  expect(scrollTo).not.toHaveBeenCalled();
});

it("moves the page for real and back, once Safari has settled, even when it says it is straight", () => {
  document.body.innerHTML = `<section id="game"></section>`;
  const tops: number[] = [];
  vi.spyOn(window, "scrollTo").mockImplementation(((o: ScrollToOptions) => void tops.push(o.top!)) as typeof window.scrollTo);
  vi.stubGlobal("scrollX", 0);
  vi.stubGlobal("scrollY", 40);
  holdPage(document.querySelector("#game")!);
  window.dispatchEvent(new Event("resize"));
  expect(tops).toEqual([]);
  vi.advanceTimersByTime(400);
  expect(tops).toEqual([39, 40]);
});
