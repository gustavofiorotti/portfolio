import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import en from "@/messages/en.json";
import pt from "@/messages/pt.json";
import { MAIN_ID, SkipLink } from "./SkipLink";

describe("SkipLink", () => {
  afterEach(cleanup);

  it("points at the page's main and keeps its padding when focused", () => {
    render(<SkipLink label={pt.nav.skipToContent} />);
    const link = screen.getByRole("link", { name: "Pular para o conteúdo" });
    expect(link.getAttribute("href")).toBe(`#${MAIN_ID}`);
    // sr-only and not-sr-only both zero the padding: it has to come back on focus
    expect(link.className).toMatch(/focus:px-4 .*focus:py-2/);
  });

  it("has an English label", () => {
    expect(en.nav.skipToContent).toBe("Skip to content");
  });
});
