import { act, cleanup, render, renderHook } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import en from "@/messages/en.json";
import pt from "@/messages/pt.json";
import { MenuIcon } from "@/components/header/MenuIcon";
import { SpeechBubble, useSpeech } from "./SpeechBubble";
import type { Say } from "./MascotScene";
import type { Layout } from "./ViewRig";

const wrapper = ({ children }: { children: ReactNode }) => (
  <NextIntlClientProvider locale="pt" messages={pt}>
    {children}
  </NextIntlClientProvider>
);

describe("useSpeech", () => {
  it("the first happy stroke after the pokes answers at once, with the pet words", () => {
    vi.spyOn(performance, "now").mockReturnValue(10_000);
    const { result } = renderHook(() => useSpeech(), { wrapper });
    act(() => result.current.say("angry"));
    expect(result.current.line?.text).toBe(pt.bobby.angry[0]);

    // right after, still inside the reaction gap: a plain "pet" would wait, "soothed" does not
    vi.spyOn(performance, "now").mockReturnValue(10_200);
    act(() => result.current.say("pet"));
    expect(result.current.line?.text).toBe(pt.bobby.angry[0]);
    act(() => result.current.say("soothed"));
    expect(pt.bobby.pet).toContain(result.current.line?.text);
    vi.restoreAllMocks();
  });

  it("the petting face takes an angry bubble away, but leaves other lines", () => {
    vi.spyOn(performance, "now").mockReturnValue(20_000);
    const { result } = renderHook(() => useSpeech(), { wrapper });
    act(() => result.current.say("angry"));
    act(() => result.current.say("hush"));
    expect(result.current.line).toBeNull();

    act(() => result.current.say("hello"));
    act(() => result.current.say("hush"));
    expect(result.current.line?.text).toBe(pt.bobby.hello[0]);
    vi.restoreAllMocks();
  });

  it("the first idle line is never the secret's egg", () => {
    vi.spyOn(performance, "now").mockReturnValue(30_000);
    const { result } = renderHook(() => useSpeech(), { wrapper });
    act(() => result.current.say("idle"));
    expect(result.current.line?.text).not.toContain("🥚");
    expect(en.bobby.idle[0]).not.toContain("🥚");
    vi.restoreAllMocks();
  });

  it.each([
    [null, true],
    ["0", false],
    ["1", false],
  ])("invites to the sounds once, and only who never chose about them (stored: %s)", (stored, invites) => {
    localStorage.clear();
    sessionStorage.clear();
    if (stored) localStorage.setItem("game-muted", stored);
    const now = vi.spyOn(performance, "now").mockReturnValue(50_000);
    const { result } = renderHook(() => useSpeech(), { wrapper });
    const heard = [];
    for (let i = 0; i < 9; i++) {
      now.mockReturnValue(50_000 + i * 30_000);
      act(() => result.current.say("idle"));
      heard.push(result.current.line?.text);
    }
    expect(heard.indexOf(pt.bobby.sound[0])).toBe(invites ? 0 : -1);
    expect(heard.filter((text) => text === pt.bobby.sound[0])).toHaveLength(invites ? 1 : 0);
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it("invites to the sounds right after the hello, and never cuts a line for it", () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "performance"] });
    localStorage.clear();
    sessionStorage.clear();
    const { result } = renderHook(() => useSpeech(), { wrapper });
    const wait = (ms: number) => act(() => void vi.advanceTimersByTime(ms));
    act(() => result.current.say("hello"));
    wait(2300);
    expect(result.current.line?.kind).toBe("hello");
    wait(150); // it fades
    wait(350);
    expect(result.current.line?.text).toBe(pt.bobby.sound[0]);
    wait(4000);
    expect(result.current.line).toBeNull(); // once
    vi.useRealTimers();
    sessionStorage.clear();
  });

  describe("poked before the invitation", () => {
    const start = () => {
      vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "performance"] });
      localStorage.clear();
      sessionStorage.clear();
      const { result } = renderHook(() => useSpeech(), { wrapper });
      act(() => result.current.say("hello"));
      return {
        say: (what: Say) => act(() => result.current.say(what)),
        wait: (ms: number) => act(() => void vi.advanceTimersByTime(ms)),
        text: () => result.current.line?.text,
      };
    };
    const invitation = pt.bobby.sound[0];
    afterEach(() => {
      cleanup();
      vi.useRealTimers();
      sessionStorage.clear();
    });

    it("it comes as soon as he is over it and his yelp has faded", () => {
      const { say, wait, text } = start();
      wait(1000);
      say("poke");
      expect(text()).toBe(pt.bobby.poke[0]);
      wait(1550);
      say("calm"); // the yelp is still there: it is not cut
      wait(800);
      expect(text()).toBe(pt.bobby.poke[0]);
      wait(100);
      wait(350);
      expect(text()).toBe(invitation);
    });

    it("never while he is cross, not even after a calm line", () => {
      const { say, wait, text } = start();
      wait(1000);
      say("angry");
      wait(2450);
      wait(1000);
      expect(text()).toBeUndefined();
      say("switchOn");
      wait(2450);
      wait(1000);
      expect(text()).toBeUndefined();
      say("calm");
      wait(350);
      expect(text()).toBe(invitation);
    });

    it("a poke too soon for a yelp also holds it", () => {
      const { say, wait, text } = start();
      wait(300);
      say("poke");
      expect(text()).toBe(pt.bobby.hello[0]);
      wait(2450);
      wait(1000);
      expect(text()).toBeUndefined();
      say("calm");
      wait(350);
      expect(text()).toBe(invitation);
    });

    it("wiped out by a click, it is made again; seen to the end, it is not", () => {
      const { say, wait, text } = start();
      wait(2450);
      wait(350);
      expect(text()).toBe(invitation);
      wait(1000);
      say("poke");
      expect(text()).toBe(pt.bobby.poke[0]);
      wait(2450);
      say("calm");
      wait(350);
      expect(text()).toBe(invitation);
      wait(3650);
      expect(text()).toBeUndefined();
      say("poke");
      wait(2450);
      say("calm");
      wait(1000);
      expect(text()).toBeUndefined();
    });
  });

  it("does not invite again after a reload or in the other language", () => {
    localStorage.clear();
    sessionStorage.clear();
    const now = vi.spyOn(performance, "now").mockReturnValue(50_000);
    const first = renderHook(() => useSpeech(), { wrapper });
    act(() => first.result.current.say("idle"));
    expect(first.result.current.line?.text).toBe(pt.bobby.sound[0]);
    first.unmount();

    now.mockReturnValue(90_000);
    const english = ({ children }: { children: ReactNode }) => (
      <NextIntlClientProvider locale="en" messages={en}>
        {children}
      </NextIntlClientProvider>
    );
    const second = renderHook(() => useSpeech(), { wrapper: english });
    act(() => second.result.current.say("idle"));
    expect(second.result.current.line?.text).toBe(en.bobby.idle[0]);
    sessionStorage.clear();
    vi.restoreAllMocks();
  });

  it("clicked and clicked, he says every angry line in order, each long enough to be read, then blows up", () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "performance"] });
    const { result } = renderHook(() => useSpeech(), { wrapper });
    act(() => void vi.advanceTimersByTime(60_000));
    const heard: string[] = [];
    for (let i = 0; i < 20; i++) {
      act(() => result.current.say(i < 2 ? "poke" : "angry"));
      const text = result.current.line!.text;
      if (heard.at(-1) !== text) heard.push(text);
      act(() => void vi.advanceTimersByTime(180));
    }
    expect(heard).toEqual([pt.bobby.poke[0], ...pt.bobby.angry]);
    act(() => result.current.say("eggDone"));
    act(() => result.current.say("switchOff"));
    expect(result.current.line?.text).toBe(pt.bobby.eggDone[0]);
    vi.useRealTimers();
  });

  it("while held he complains with a new line each time", () => {
    vi.spyOn(performance, "now").mockReturnValue(40_000);
    const { result } = renderHook(() => useSpeech(), { wrapper });
    act(() => result.current.say("idle"));
    act(() => result.current.say("held")); // replaces whatever he was saying
    const first = result.current.line?.text;
    expect(pt.bobby.held).toContain(first);
    vi.spyOn(performance, "now").mockReturnValue(43_000);
    act(() => result.current.say("held"));
    expect(result.current.line?.text).not.toBe(first);
    vi.restoreAllMocks();
  });

  it("a quick throw (a quarter of a second after the grab) still says its line", () => {
    vi.spyOn(performance, "now").mockReturnValue(50_000);
    const { result } = renderHook(() => useSpeech(), { wrapper });
    act(() => result.current.say("held"));
    vi.spyOn(performance, "now").mockReturnValue(50_250); // inside the reaction gap
    act(() => result.current.say("thrown"));
    expect(pt.bobby.thrown).toContain(result.current.line?.text);
    vi.restoreAllMocks();
  });

  it("never names the other character in his drag lines", () => {
    for (const lines of [pt.bobby.held, en.bobby.held]) {
      expect(lines.length).toBeGreaterThan(2);
      expect(lines.join(" ")).not.toMatch(/gufi/i);
    }
  });
});

describe("the invitation to the sounds", () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });
  const show = (locale: "pt" | "en", narrow: boolean) => {
    vi.stubGlobal("matchMedia", () => ({ matches: narrow, addEventListener() {}, removeEventListener() {} }));
    const messages = locale === "pt" ? pt : en;
    const layout = { current: { headX: 200, headY: 300, phone: narrow } as unknown as Layout };
    const { container } = render(
      <NextIntlClientProvider locale={locale} messages={messages}>
        <SpeechBubble line={{ text: messages.bobby.sound[0], id: 1, kind: "idle", long: true, invite: true }} layout={layout} />
      </NextIntlClientProvider>,
    );
    return container.querySelector<HTMLElement>(".bobby-bubble")!;
  };

  it.each([
    ["pt", "Ei, liga o som no menu!", "Ei, liga o som !"],
    ["en", "Hey, turn the sound on in the menu!", "Hey, turn the sound on !"],
  ] as const)("where the sounds are in the menu it shows the menu's icon and reads its words (%s)", (locale, heard, seen) => {
    const bubble = show(locale, true);
    expect(bubble.getAttribute("aria-hidden")).toBeNull();
    expect(bubble.getAttribute("role")).toBe("status");
    expect(bubble.textContent).toBe(heard);
    const icon = render(<MenuIcon />).container.querySelector("path")!.getAttribute("d");
    expect(bubble.querySelector("svg path")!.getAttribute("d")).toBe(icon);
    bubble.querySelector(".sr-only")!.remove();
    expect(bubble.textContent).toBe(seen);
  });

  it("on desktop it stays as it was: words only, skipped by screen readers", () => {
    const bubble = show("pt", false);
    expect(bubble.textContent).toBe(pt.bobby.sound[0]);
    expect(bubble.querySelector("svg")).toBeNull();
    expect(bubble.getAttribute("aria-hidden")).toBe("true");
  });
});
