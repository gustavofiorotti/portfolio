import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { DayTip } from "./DayTip";

afterEach(cleanup);

const rect = (left: number, width: number, top = 0, height = 15) =>
  ({ left, right: left + width, top, bottom: top + height, width, height, x: left, y: top, toJSON() {} }) as DOMRect;

function setup(cellLeft: number, fade?: string) {
  const container = document.createElement("div");
  const scroller = document.createElement("div");
  const anchor = document.createElement("span");
  container.getBoundingClientRect = () => rect(0, 300, 0, 200);
  scroller.getBoundingClientRect = () => rect(0, 300, 50, 120);
  anchor.getBoundingClientRect = () => rect(cellLeft, 15, 60);
  if (fade) scroller.dataset.fade = fade;
  render(<DayTip anchor={anchor} container={container} scroller={scroller} open title="1" date="d" />);
  // portaled to <body>, over Bobby's canvas
  return document.querySelector<HTMLElement>(".gh-tip-body")!.parentElement!.style.visibility;
}

describe("DayTip", () => {
  it("lives in <body>, fixed above Bobby's canvas, not inside <main>", () => {
    setup(100);
    const outer = document.querySelector<HTMLElement>(".gh-tip-body")!.parentElement!;
    expect(outer.parentElement).toBe(document.body);
    expect(outer.className).toMatch(/\bfixed\b.*\bz-20\b/);
  });

  it("a cell at an edge without fade is visible (the latest day, first column)", () => {
    expect(setup(285 - 3)).toBe(""); // center 10.5px from the right edge
    expect(setup(3, "right")).toBe("");
  });

  it("a cell under a faded edge is hidden", () => {
    expect(setup(285 - 3, "right")).toBe("hidden");
    expect(setup(3, "both")).toBe("hidden");
  });
});
