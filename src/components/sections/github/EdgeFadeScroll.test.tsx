import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { EdgeFadeScroll } from "./EdgeFadeScroll";

// jsdom has no layout: give every element the widths of a scroller with (or without) overflow
function widths(scroll: number, client: number) {
  vi.spyOn(HTMLElement.prototype, "scrollWidth", "get").mockReturnValue(scroll);
  vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(client);
}

const renderIt = () =>
  render(
    <EdgeFadeScroll className="inner">
      <span>grade</span>
    </EdgeFadeScroll>,
  ).container.firstElementChild as HTMLElement;

describe("EdgeFadeScroll", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("has no fade and is not a tab stop when everything fits", () => {
    widths(300, 300);
    const inner = renderIt();
    expect(inner.dataset.fade).toBeUndefined();
    expect(inner.tabIndex).toBe(-1);
  });

  it("with overflow, fades the edge that hides content", () => {
    widths(900, 300);
    expect(renderIt().dataset.fade).toBe("right"); // ltr, at the start: weeks hidden on the right
  });
});
