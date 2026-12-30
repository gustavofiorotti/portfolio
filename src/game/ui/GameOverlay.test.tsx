import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import pt from "@/messages/pt.json";
import GameOverlay from "./GameOverlay";

// jsdom has no WebGL
vi.mock("../render", () => ({
  createRenderer: () => ({ draw() {}, resize() {}, dispose() {}, locate: () => ({ x: 0, y: 0, size: 1 }) }),
}));

let turned: () => void = () => {};
const upright = (on: boolean) =>
  vi.stubGlobal("matchMedia", (q: string) => ({ matches: on && q.includes("portrait"), addEventListener: (_: string, l: () => void) => { turned = l; }, removeEventListener() {} }));
const button = (name: string) => screen.queryByRole("button", { name });

beforeEach(() => {
  vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
  upright(false);
});

afterEach(cleanup);

const open = (onExit = vi.fn(), ready = true) => ({
  onExit,
  ...render(
    <NextIntlClientProvider locale="pt" messages={pt} timeZone="America/Sao_Paulo">
      <GameOverlay dark checkpoint={0} from={null} light={null} running ready={ready} onPlace={() => {}} onMove={() => {}} onLand={() => {}} onExit={onExit} />
    </NextIntlClientProvider>,
  ),
});

describe("GameOverlay", () => {
  it("takes the focus, holds the page still and gives it back on the way out", () => {
    const { unmount } = open();
    expect(document.activeElement).toBe(screen.getByRole("dialog"));
    expect(document.documentElement.style.overflow).toBe("hidden");
    unmount();
    expect(document.documentElement.style.overflow).toBe("");
  });

  it("shows the controls only after Gufi has landed", async () => {
    const { unmount } = open(vi.fn(), false);
    expect(screen.queryByRole("button", { name: pt.game.jump })).toBeNull();
    unmount();
    open();
    await screen.findByRole("button", { name: pt.game.jump });
  });

  it("leaves with Esc and with the button while he is still arriving", () => {
    const { onExit } = open(vi.fn(), false);
    fireEvent.keyDown(window, { key: "Escape" });
    fireEvent.click(button(pt.game.exit)!);
    expect(onExit).toHaveBeenCalledTimes(2);
  });

  it("Esc pauses, and leaving is a choice in the pause", async () => {
    const { onExit } = open();
    await screen.findByRole("button", { name: pt.game.pause });
    fireEvent.keyDown(window, { key: "Escape" });
    const go = await screen.findByRole("button", { name: pt.game.continue });
    expect(document.activeElement).toBe(go);
    expect(button(pt.game.jump)).toBeNull();
    fireEvent.keyDown(go, { key: "ArrowDown" });
    expect(document.activeElement).toBe(button(pt.game.back));
    fireEvent.keyDown(document.activeElement!, { key: "ArrowRight" });
    expect(document.activeElement).toBe(button(pt.game.controls));
    fireEvent.keyDown(document.activeElement!, { key: "ArrowLeft" });
    expect(document.activeElement).toBe(button(pt.game.back));
    fireEvent.click(go);
    await waitFor(() => expect(button(pt.game.continue)).toBeNull());
    expect(document.activeElement).toBe(screen.getByRole("dialog"));
    expect(onExit).not.toHaveBeenCalled();
    fireEvent.keyDown(window, { key: "Escape" });
    fireEvent.click(await screen.findByRole("button", { name: pt.game.leave }));
    expect(onExit).toHaveBeenCalledTimes(1);
  });

  it("lists the controls from the pause, and Esc goes back one step at a time", async () => {
    open();
    await screen.findByRole("button", { name: pt.game.pause });
    fireEvent.keyDown(window, { key: "Escape" });
    fireEvent.click(await screen.findByRole("button", { name: pt.game.controls }));
    expect(document.activeElement).toBe(button(pt.game.toMenu));
    expect(screen.getAllByText("Esc").length).toBeGreaterThan(0);
    fireEvent.keyDown(document.activeElement!, { key: "Escape" });
    expect(document.activeElement).toBe(button(pt.game.controls));
    fireEvent.keyDown(document.activeElement!, { key: "Escape" });
    await waitFor(() => expect(button(pt.game.controls)).toBeNull());
  });

  it("a click on the sound leaves the focus in the pause, and Esc still goes back one step", async () => {
    open();
    fireEvent.click(await screen.findByRole("button", { name: pt.game.pause }));
    fireEvent.click(await screen.findByRole("button", { name: pt.game.controls }));
    const sound = () => document.querySelector<HTMLElement>(".game-sound")!;
    const click = () => { sound().focus(); fireEvent.click(sound(), { detail: 1 }); };
    click();
    expect(document.activeElement).toBe(screen.getByRole("dialog", { name: pt.game.controls }));
    // from the sound itself too, for whoever got there with Tab
    sound().focus();
    fireEvent.keyDown(sound(), { key: "Escape" });
    expect(document.activeElement).toBe(button(pt.game.controls));
    click();
    fireEvent.keyDown(document.activeElement!, { key: "ArrowUp" });
    expect(document.activeElement).toBe(button(pt.game.leave));
  });

  it("lists what fingers do on a touch screen", async () => {
    vi.stubGlobal("matchMedia", (q: string) => ({ matches: q === "(pointer: coarse)", addEventListener() {}, removeEventListener() {} }));
    open();
    fireEvent.click(await screen.findByRole("button", { name: pt.game.pause }));
    fireEvent.click(await screen.findByRole("button", { name: pt.game.controls }));
    screen.getByText(pt.game.howSlide);
    // a hint that there is more below, until the end is reached
    const list = document.querySelector<HTMLElement>(".game-controls")!;
    for (const [name, value] of [["clientHeight", 100], ["scrollHeight", 180]] as const) Object.defineProperty(list, name, { value });
    fireEvent.scroll(list);
    expect(list.dataset.more).toBe("true");
    list.scrollTop = 80;
    fireEvent.scroll(list);
    expect(list.dataset.more).toBe("false");
    expect(screen.queryByText("Esc")).toBeNull();
  });

  it("waits for the phone to be turned, or for whoever prefers it upright", async () => {
    upright(true);
    const { unmount } = open();
    expect(button(pt.game.jump)).toBeNull();
    fireEvent.click(await screen.findByRole("button", { name: pt.game.stay }));
    await screen.findByRole("button", { name: pt.game.jump });
    unmount();
    open();
    await screen.findByRole("button", { name: pt.game.stay });
    upright(false);
    act(() => turned());
    await screen.findByRole("button", { name: pt.game.jump });
  });
});
