import { act, cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { ThemeColorSync } from "./ThemeColorSync";

const colors = () => [...document.querySelectorAll('meta[name="theme-color"]')].map((m) => m.getAttribute("content"));

describe("ThemeColorSync", () => {
  afterEach(() => {
    cleanup();
    document.head.innerHTML = "";
    delete document.documentElement.dataset.theme;
  });

  it("corrects a theme-color tag written after hydration with the server's color", async () => {
    document.documentElement.dataset.theme = "dark";
    document.head.innerHTML = '<meta name="theme-color" media="(prefers-color-scheme: light)" content="#fafaf9">';
    render(<ThemeColorSync />);
    expect(colors()).toEqual(["#131211"]);
    await act(async () => {
      document.head.insertAdjacentHTML("beforeend", '<meta name="theme-color" media="(prefers-color-scheme: light)" content="#fafaf9">');
      await new Promise((r) => setTimeout(r, 0)); // MutationObserver callbacks are microtasks
    });
    expect(colors()).toEqual(["#131211", "#131211"]);
  });
});
