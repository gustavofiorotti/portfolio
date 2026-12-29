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

  it("has light and wave only once it is a pill, past the top", () => {
    render(
      <NextIntlClientProvider locale="pt" messages={pt} timeZone="America/Sao_Paulo">
        <Header />
      </NextIntlClientProvider>,
    );
    const light = brandLight();
    const brand = light.parentElement!;
    fireEvent.click(brand, { detail: 1 });
    expect(light.dataset.off).toBe("true"); // at the top it is just the logo
    expect(brand.dataset.pulse).toBeUndefined();
    const section = document.createElement("section"); // jsdom puts it at 0: already reached
    section.id = "projetos";
    document.body.append(section);
    act(() => {
      window.dispatchEvent(new Event("scroll"));
      vi.advanceTimersByTime(20);
    });
    expect(brandLight()).toBe(light); // the same element: a wave under way goes on
    expect(light.dataset.off).toBeUndefined();
    fireEvent.click(brand, { detail: 1 });
    expect(brand.dataset.pulse).toBe("");
  });
});

describe("the header's sound button", () => {
  it("is inside the pill, right before the menu", () => {
    Element.prototype.scrollTo = () => {};
    vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }));
    render(
      <NextIntlClientProvider locale="pt" messages={pt} timeZone="America/Sao_Paulo">
        <Header />
      </NextIntlClientProvider>,
    );
    const sound = document.querySelector("header .sound-toggle")!; // the class Bobby's words look for
    expect(sound.getAttribute("aria-label")).toBe(pt.nav.sound);
    // on phones it and the language leave the header, which keeps the menu alone
    expect(sound.className).toContain("max-lg:hidden");
    expect(document.querySelector("header a[hreflang]")!.className).toContain("max-lg:hidden");
    expect(sound.nextElementSibling?.getAttribute("aria-label")).toContain(pt.cmd.open);
    cleanup();
    vi.unstubAllGlobals();
    delete (Element.prototype as Partial<Element>).scrollTo;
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

  // the mouse somewhere on a topic; each spot is a new one, or it would not be a move
  let spot = 0;
  const hover = (id: string, screenX = ++spot) => fireEvent.mouseMove(topic(id), { screenX, screenY: 1 });
  const pill = () => document.querySelector<HTMLElement>(".nav-pill")!;
  const snaps = () => pill().dataset.snap !== undefined;

  it("the pill goes to the topic under the mouse and back, and the bold stays on the current one", () => {
    frames(200);
    hover("sobre");
    expect([current(), pillLeft(), snaps()]).toEqual(["projetos", "200px", false]);
    fireEvent.mouseLeave(pill().parentElement!);
    expect([current(), pillLeft(), snaps()]).toEqual(["projetos", "0px", false]);
  });

  it("a click pins it at once, whatever the mouse passes over until the page arrives", () => {
    frames(200);
    hover("contato");
    fireEvent.click(topic("contato"));
    expect([current(), pillLeft(), snaps()]).toEqual(["contato", "300px", true]);
    frames(300);
    hover("sobre");
    hover("experiencia");
    expect([current(), pillLeft(), snaps()]).toEqual(["contato", "300px", true]);
    fireEvent.mouseLeave(pill().parentElement!);
    frames(3000);
    expect([current(), pillLeft()]).toEqual(["contato", "300px"]);
    hover("sobre"); // there: the mouse counts again
    expect([current(), pillLeft(), snaps()]).toEqual(["contato", "200px", false]);
  });

  it("a click on the current topic also pins it, with the pill still on its way back", () => {
    frames(200);
    hover("sobre");
    hover("projetos");
    expect(snaps()).toBe(false);
    fireEvent.click(topic("projetos"));
    expect([current(), pillLeft(), snaps()]).toEqual(["projetos", "0px", true]);
  });

  it("scrolling by hand takes pill and bold together, even with the mouse resting on a topic", () => {
    frames(200);
    hover("contato", 900);
    act(() => window.scrollTo({ top: 1500 }));
    frames(20);
    expect([current(), pillLeft(), snaps()]).toEqual(["experiencia", "100px", false]);
    frames(200);
    hover("contato", 900); // the header slid under a mouse that did not move
    expect(pillLeft()).toBe("100px");
  });

  it("at the top the pill shows up right on the topic under the mouse, without sliding there", () => {
    act(() => window.scrollTo({ top: -500 }));
    frames(200);
    expect(pill().style.opacity).toBe("0");
    hover("sobre");
    expect([pill().style.opacity, pillLeft(), snaps()]).toEqual(["1", "200px", true]);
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

  // which topics show their light and wave: always the one with the pill, and no other
  const showing = (nav: string) =>
    [...document.querySelectorAll<HTMLElement>(`${nav} [data-nav]`)].filter((a) => a.querySelector<HTMLElement>(".btn-light")!.dataset.away === undefined).map((a) => a.dataset.nav);

  it("light up only where the pill is, under the mouse and after a click", () => {
    const nav = "nav:has(.nav-pill)";
    frames(200);
    expect(showing(nav)).toEqual(["projetos"]);
    hover("sobre");
    expect(showing(nav)).toEqual(["sobre"]);
    fireEvent.click(topic("sobre"), { detail: 1 });
    expect(topic("sobre").dataset.pulse).toBe("");
    fireEvent.click(topic("contato"), { detail: 1 }); // the wave on Sobre goes away with the pill
    expect(showing(nav)).toEqual(["contato"]);
    expect(topic("contato").dataset.pulse).toBe("");
  });

  it("on the phone's strip a tap starts the wave on the tapped topic, which already has the pill", () => {
    const nav = "nav:not(:has(.nav-pill))";
    const sobre = document.querySelector<HTMLElement>(`${nav} [data-nav="sobre"]`)!;
    fireEvent.click(sobre, { detail: 1 });
    expect(showing(nav)).toEqual(["sobre"]);
    expect(sobre.dataset.pulse).toBe("");
    expect(sobre.dataset.lit).toBeUndefined();
  });
});
