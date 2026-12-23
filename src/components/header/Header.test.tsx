import { act, cleanup, render } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import pt from "@/messages/pt.json";
import { Header } from "./Header";

vi.mock("next/navigation", () => ({ useRouter: () => ({}), usePathname: () => "/" }));

const brandLight = () => document.querySelector<HTMLElement>(".brand > .btn-light")!;

describe("the header's gus.poke.site button", () => {
  beforeEach(() => {
    Element.prototype.scrollTo = () => {}; // not in jsdom; the phone menu centers its topic with it
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame"] });
    vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }));
  });
  afterEach(() => {
    cleanup();
    document.getElementById("projetos")?.remove();
    vi.useRealTimers();
    vi.unstubAllGlobals();
    delete (Element.prototype as Partial<Element>).scrollTo;
  });

  it("follows the mouse with its light only once it is a pill, past the top", () => {
    render(
      <NextIntlClientProvider locale="pt" messages={pt} timeZone="America/Sao_Paulo">
        <Header />
      </NextIntlClientProvider>,
    );
    const light = brandLight();
    expect(light.dataset.click).toBe("true"); // at the top: no light on hover
    const section = document.createElement("section"); // jsdom puts it at 0: already reached
    section.id = "projetos";
    document.body.append(section);
    act(() => {
      window.dispatchEvent(new Event("scroll"));
      vi.advanceTimersByTime(20);
    });
    expect(brandLight()).toBe(light); // the same element: a wave under way goes on
    expect(light.dataset.click).toBeUndefined();
  });
});
