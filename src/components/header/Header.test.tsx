import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import pt from "@/messages/pt.json";
import { smoothScrollTo } from "@/lib/motion-utils";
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

describe("the header's topics", () => {
  const TOPS = { projetos: 100, experiencia: 1100, sobre: 2100, contato: 3100 };
  let y = 0;
  const frames = (ms: number) => act(() => void vi.advanceTimersByTime(ms));
  const topic = (id: string) => document.querySelector<HTMLElement>(`nav:has(.nav-pill) [data-nav="${id}"]`)!;
  const current = () => document.querySelector<HTMLElement>('nav:has(.nav-pill) [aria-current="location"]')?.dataset.nav;
  const pillLeft = () => document.querySelector<HTMLElement>(".nav-pill")!.style.left;

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance", "setTimeout", "clearTimeout"] });
    vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }));
    Element.prototype.scrollTo = () => {};
    y = 0;
    vi.spyOn(window, "scrollY", "get").mockImplementation(() => y);
    vi.spyOn(document.documentElement, "scrollHeight", "get").mockReturnValue(5000);
    vi.stubGlobal("innerHeight", 800);
    vi.stubGlobal("scrollTo", ({ top }: ScrollToOptions) => {
      y = top!;
      window.dispatchEvent(new Event("scroll"));
    });
    // each topic 100 px after the previous one, so the pill's place tells the topic
    vi.spyOn(HTMLElement.prototype, "offsetLeft", "get").mockImplementation(function (this: HTMLElement) {
      return Object.keys(TOPS).indexOf(this.dataset.nav ?? "") * 100;
    });
    for (const [id, top] of Object.entries(TOPS)) {
      const el = document.createElement("section");
      el.id = id;
      el.getBoundingClientRect = () => ({ top: top - y }) as DOMRect;
      document.body.append(el);
    }
    render(
      <NextIntlClientProvider locale="pt" messages={pt} timeZone="America/Sao_Paulo">
        <Header />
      </NextIntlClientProvider>,
    );
    act(() => window.scrollTo({ top: 28 }));
    frames(20);
  });
  afterEach(() => {
    frames(3000); // no jump left on its way to the next test
    cleanup();
    Object.keys(TOPS).forEach((id) => document.getElementById(id)?.remove());
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    delete (Element.prototype as Partial<Element>).scrollTo;
  });

  it("the mouse over a topic does not move the pill", () => {
    expect([current(), pillLeft()]).toEqual(["projetos", "0px"]);
    fireEvent.mouseEnter(topic("contato"));
    fireEvent.mouseOver(topic("contato"));
    expect([current(), pillLeft()]).toEqual(["projetos", "0px"]);
  });

  it("a click takes pill and bold straight to the topic, past the sections on the way", () => {
    fireEvent.click(topic("contato"));
    const seen = new Set([`${current()} ${pillLeft()}`]);
    for (let i = 0; i < 150; i++) {
      frames(16);
      seen.add(`${current()} ${pillLeft()}`);
    }
    expect(y).toBe(3028);
    expect([...seen]).toEqual(["contato 300px"]);
  });

  it("a jump from elsewhere (the command menu) does the same", () => {
    act(() => smoothScrollTo("contato", 72));
    const seen = new Set<string | undefined>();
    for (let i = 0; i < 150; i++) {
      frames(16);
      seen.add(current());
    }
    seen.delete("projetos"); // the frame before the page starts to move
    expect([...seen]).toEqual(["contato"]);
  });

  it("follows the page again once the visitor scrolls halfway", () => {
    fireEvent.click(topic("contato"));
    frames(600);
    expect(current()).toBe("contato");
    act(() => {
      const wheel = new Event("wheel");
      Object.defineProperty(wheel, "timeStamp", { value: Infinity });
      window.dispatchEvent(wheel);
    });
    frames(40);
    expect(y).toBeLessThan(2900);
    expect(current()).not.toBe("contato");
  });

  it.each(["mouseDown", "touchStart"] as const)("another topic clicked halfway (%s): straight to it, not to the section passing by", (press) => {
    fireEvent.click(topic("contato"));
    frames(600);
    const late = (e: Event) => (Object.defineProperty(e, "timeStamp", { value: Infinity }), e);
    fireEvent(topic("projetos"), late(new Event(press.toLowerCase(), { bubbles: true })));
    const seen: (string | undefined)[] = [];
    for (let i = 0; i < 6; i++) {
      frames(16); // the button is held for a moment
      seen.push(current());
    }
    fireEvent.click(topic("projetos"));
    for (let i = 0; i < 150; i++) {
      seen.push(current());
      frames(16);
    }
    expect(y).toBe(28);
    expect(seen.filter((id, i) => id !== seen[i - 1])).toEqual(["contato", "projetos"]);
  });

  it("a finger that drags from a topic takes the page back", () => {
    fireEvent.click(topic("contato"));
    frames(600);
    fireEvent(topic("sobre"), Object.defineProperty(new Event("touchmove", { bubbles: true }), "timeStamp", { value: Infinity }));
    frames(40);
    expect(y).toBeLessThan(2900);
    expect(current()).not.toBe("contato");
  });

  it("have neither light nor wave", () => {
    expect(document.querySelectorAll("[data-nav] .btn-light")).toHaveLength(0);
  });
});
