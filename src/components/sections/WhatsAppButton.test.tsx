import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import en from "@/messages/en.json";
import pt from "@/messages/pt.json";
import { SOCIAL_LINKS } from "@/lib/contact";
import { WhatsAppButton } from "./WhatsAppButton";

const show = (locale: "pt" | "en") =>
  render(
    <NextIntlClientProvider locale={locale} messages={locale === "pt" ? pt : en}>
      <WhatsAppButton />
    </NextIntlClientProvider>,
  );

describe("WhatsAppButton", () => {
  beforeEach(() => {
    vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it.each([
    ["pt", "WhatsApp (abre em nova aba)", "Oi, Gustavo! Vi seu portfólio e queria conversar com você sobre "],
    ["en", "WhatsApp (opens in a new tab)", "Hi Gustavo! I saw your portfolio and would like to talk with you about "],
  ] as const)("opens the professional number in a new tab, with the greeting typed (%s)", (locale, name, greeting) => {
    show(locale);
    const link = screen.getByRole("link", { name });
    const href = link.getAttribute("href")!;
    expect(href).toMatch(/^https:\/\/wa\.me\/5511981068630\?text=[\w%.!'()*~-]+$/); // encoded: no raw space or accent
    expect(href.endsWith("%20")).toBe(true); // the space the visitor goes on typing after
    expect(new URL(href).searchParams.get("text")).toBe(greeting);
    expect(link.getAttribute("target")).toBe("_blank");
    expect(link.getAttribute("rel")).toContain("noopener");
    expect(link.textContent).toBe("WhatsApp");
  });

  it("stays out of the dock's list of networks", () => {
    expect(SOCIAL_LINKS.map((l) => l.id)).toEqual(["linkedin", "x", "github", "instagram"]);
  });

  it("the glyph's light follows the mouse and rests when it leaves, but ignores a finger", () => {
    const { container } = show("pt");
    const link = screen.getByRole("link");
    const lightX = () => container.querySelector("fePointLight")!.getAttribute("x");
    container.querySelector("svg")!.getBoundingClientRect = () => ({ left: 100, top: 10, width: 24, height: 24 }) as DOMRect;
    expect(lightX()).toBe("3");
    fireEvent.pointerMove(link, { pointerType: "touch", clientX: 118, clientY: 20 });
    expect(lightX()).toBe("3");
    fireEvent.pointerMove(link, { pointerType: "mouse", clientX: 118, clientY: 20 });
    expect(lightX()).toBe("18");
    fireEvent.pointerLeave(link, { pointerType: "mouse" });
    expect(lightX()).toBe("3");
  });
});
