import { act, renderHook } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import en from "@/messages/en.json";
import pt from "@/messages/pt.json";
import { useSpeech } from "./SpeechBubble";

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

  it("the secret's bar stays through the clicks, and nothing speaks over it", () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "performance"] });
    const { result } = renderHook(() => useSpeech(), { wrapper });
    const step = (filled: number, done = false) => act(() => result.current.say("eggStep", { filled, total: 5, done }));
    const wait = (ms: number) => act(() => void vi.advanceTimersByTime(ms));
    wait(60_000);
    step(1);
    const id = result.current.line?.id;
    for (let i = 0; i < 6; i++) {
      wait(1000);
      act(() => result.current.say("angry"));
      act(() => result.current.say("held"));
      step(2);
      expect(result.current.line).toMatchObject({ id, egg: { filled: 2 } });
      expect(result.current.line?.leaving).toBeUndefined();
    }
    step(5, true);
    act(() => result.current.say("switchOff"));
    expect(result.current.line?.text).toBe(pt.bobby.eggDone[0]);
    wait(2500);
    expect(result.current.line).toBeNull();
    step(1);
    wait(1500);
    expect(result.current.line?.leaving).toBe(true); // the count is lost: so is the bar
    wait(300);
    expect(result.current.line).toBeNull();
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
