import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { THEME_COLOR, THEME_KEY, themeInitScript } from "./theme";

const run = () => new Function(themeInitScript)();

function mockSystem(dark: boolean) {
  vi.stubGlobal("matchMedia", (q: string) => ({ matches: dark && q.includes("dark") }));
}

describe("themeInitScript", () => {
  afterEach(() => {
    localStorage.clear();
    delete document.documentElement.dataset.theme;
    vi.unstubAllGlobals();
  });

  it("uses the saved theme when there is one", () => {
    mockSystem(false);
    localStorage.setItem(THEME_KEY, "dark");
    run();
    expect(document.documentElement.dataset.theme).toBe("dark");
  });

  it("falls back to the system preference", () => {
    mockSystem(true);
    run();
    expect(document.documentElement.dataset.theme).toBe("dark");
  });

  it("ignores an invalid saved value", () => {
    mockSystem(false);
    localStorage.setItem(THEME_KEY, "purple");
    run();
    expect(document.documentElement.dataset.theme).toBe("light");
  });
});

describe("opening flag", () => {
  afterEach(() => {
    sessionStorage.clear();
    delete document.documentElement.dataset.intro;
    vi.unstubAllGlobals();
  });

  it("plays the opening on the first visit of the session", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: false }));
    run();
    expect(document.documentElement.dataset.intro).toBe("wait");
  });

  it("skips it when it was already seen or with reduced motion", () => {
    vi.stubGlobal("matchMedia", (q: string) => ({ matches: q.includes("reduce") }));
    run();
    expect(document.documentElement.dataset.intro).toBeUndefined();
    vi.stubGlobal("matchMedia", () => ({ matches: false }));
    sessionStorage.setItem("intro-seen", "1");
    run();
    expect(document.documentElement.dataset.intro).toBeUndefined();
  });
});

describe("theme-color", () => {
  afterEach(() => {
    localStorage.clear();
    document.head.innerHTML = "";
    delete document.documentElement.dataset.theme;
    vi.unstubAllGlobals();
  });

  it("matches --bg of each theme in globals.css", () => {
    const css = readFileSync("src/app/globals.css", "utf8");
    const bg = (block: string) => css.match(new RegExp(`${block}\\s*\\{[^}]*?--bg:\\s*(#[0-9a-f]{6})`, "i"))?.[1];
    expect(bg(":root")).toBe(THEME_COLOR.light);
    expect(bg(':root\\[data-theme="dark"\\]')).toBe(THEME_COLOR.dark);
  });

  it("follows the saved theme, not the system one", () => {
    document.head.innerHTML = '<meta name="theme-color" media="(prefers-color-scheme: light)" content="#fafaf9"><meta name="theme-color" media="(prefers-color-scheme: dark)" content="#131211">';
    vi.stubGlobal("matchMedia", () => ({ matches: false }));
    localStorage.setItem(THEME_KEY, "dark");
    run();
    const colors = [...document.querySelectorAll('meta[name="theme-color"]')].map((m) => m.getAttribute("content"));
    expect(colors).toEqual([THEME_COLOR.dark, THEME_COLOR.dark]);
  });
});
