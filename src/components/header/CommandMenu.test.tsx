import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, describe, expect, it, vi } from "vitest";
import en from "@/messages/en.json";
import pt from "@/messages/pt.json";
import { CommandMenu } from "./CommandMenu";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/lib/sound/engine", () => ({ createEngine: () => ({ play() {}, mute() {}, hush() {} }) }));

function setup(platform: string, finePointer: boolean, locale: "pt" | "en" = "pt", narrow = false) {
  vi.spyOn(navigator, "platform", "get").mockReturnValue(platform);
  vi.stubGlobal("matchMedia", (q: string) => ({ matches: q.includes("any-pointer: fine") ? finePointer : q.includes("max-width: 1023") ? narrow : false, addEventListener() {}, removeEventListener() {} }));
  // jsdom has no ResizeObserver or scrollIntoView, which cmdk uses
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  Element.prototype.scrollIntoView = () => {};
  return render(
    <NextIntlClientProvider locale={locale} messages={locale === "pt" ? pt : en}>
      <CommandMenu />
    </NextIntlClientProvider>,
  );
}

describe("CommandMenu", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("shows ⌘K on a Mac and Ctrl K on Windows", () => {
    setup("MacIntel", true);
    expect(screen.getByRole("button", { name: "Abrir menu de comandos (⌘K)" })).toBeTruthy();
    cleanup();
    setup("Win32", true);
    expect(screen.getByRole("button", { name: "Abrir menu de comandos (Ctrl K)" })).toBeTruthy();
  });

  it("on a phone it names no keyboard shortcut", () => {
    setup("iPhone", false);
    expect(screen.getByRole("button", { name: "Abrir menu de comandos" })).toBeTruthy();
  });

  it("puts the close button before the search, so the dialog does not focus the search first", async () => {
    setup("iPhone", false);
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Abrir menu de comandos" })));
    const close = screen.getByRole("button", { name: "Fechar" });
    const input = screen.getByPlaceholderText("O que você procura?");
    expect(close.compareDocumentPosition(input) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("opened with a click and closed with Esc, its button gets the focus back without the ring", async () => {
    setup("MacIntel", true);
    const btn = screen.getByRole("button", { name: "Abrir menu de comandos (⌘K)" });
    btn.focus();
    fireEvent.pointerDown(btn);
    await act(async () => fireEvent.click(btn));
    await act(async () => fireEvent.keyDown(document.activeElement!, { key: "Escape" }));
    await act(() => new Promise((r) => requestAnimationFrame(() => r(null))));
    expect(document.activeElement).toBe(btn);
    expect(btn.hasAttribute("data-quiet-focus")).toBe(true);
  });

  it("the static HTML hides the shortcut text, so Windows never sees ⌘K blink", () => {
    vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
    const html = renderToString(
      <NextIntlClientProvider locale="pt" messages={pt}>
        <CommandMenu />
      </NextIntlClientProvider>,
    );
    expect(html).toMatch(/class="hidden lg:inline invisible"/);
    expect(html).toContain('aria-label="Abrir menu de comandos"');
  });

  it("a search with no match shows only the empty message", async () => {
    setup("MacIntel", true);
    await act(async () => fireEvent.click(screen.getByRole("button", { name: /Abrir menu de comandos/ })));
    await act(async () => fireEvent.change(screen.getByPlaceholderText("O que você procura?"), { target: { value: "zzzz" } }));
    expect(screen.queryAllByRole("option").map((o) => o.textContent)).toEqual([]);
    expect(screen.getByText("Nada encontrado.")).toBeTruthy();
  });

  it("lists each project link that exists, the résumé twice, and every social in the contact data", async () => {
    setup("MacIntel", true);
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Abrir menu de comandos (⌘K)" })));
    const options = screen.getAllByRole("option").map((o) => o.textContent);
    for (const label of ["Mão na Obra: ver online", "juridiQue: ver código", "Ver currículo", "Baixar currículo (PDF)", "Copiar link do site", "Abrir LinkedIn", "Abrir GitHub", "Abrir X", "Abrir Instagram"]) {
      expect(options.some((o) => o?.startsWith(label))).toBe(true);
    }
    // juridiQue has no live site, so no "ver online" entry
    expect(options.some((o) => o?.startsWith("juridiQue: ver online"))).toBe(false);
    // Mão na Obra and UVVendas keep private repos, so no "ver código" entry
    expect(options.some((o) => /^(Mão na Obra|UVVendas): ver código/.test(o ?? ""))).toBe(false);
  });

  it("Ver currículo opens the in-site preview (the same dialog as the hero), not the PDF", async () => {
    const opened = vi.fn();
    const open = vi.spyOn(window, "open");
    window.addEventListener("resume:open", opened);
    setup("MacIntel", true);
    await act(async () => fireEvent.click(screen.getByRole("button", { name: /Abrir menu de comandos/ })));
    await act(async () => fireEvent.click(screen.getByRole("option", { name: /^Ver currículo/ })));
    // it opens only once the menu's exit is over (frames later), so the dialog gets the focus
    await vi.waitFor(() => expect(opened).toHaveBeenCalledTimes(1));
    window.removeEventListener("resume:open", opened);
    expect(open).not.toHaveBeenCalled();
  });

  it("copies the site link for the current language and confirms it", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", { ...navigator, platform: "MacIntel", clipboard: { writeText } });
    const toasts: string[] = [];
    const onToast = (e: Event) => toasts.push((e as CustomEvent<string>).detail);
    window.addEventListener("app-toast", onToast);
    setup("MacIntel", true);
    await act(async () => fireEvent.click(screen.getByRole("button", { name: /Abrir menu de comandos/ })));
    await act(async () => fireEvent.click(screen.getByRole("option", { name: /Copiar link do site/ })));
    window.removeEventListener("app-toast", onToast);
    expect(writeText).toHaveBeenCalledWith("https://gufi.vercel.app");
    expect(toasts).toEqual(["Link copiado"]);
  });

  it("turns the sounds on and off right below the light, and finds them by \"som\"", async () => {
    localStorage.removeItem("game-muted");
    setup("MacIntel", true);
    // the label follows what is heard, so the audio has to run
    vi.stubGlobal("AudioContext", class { state = "running"; async resume() {} async suspend() {} });
    const openMenu = () => act(async () => fireEvent.click(screen.getByRole("button", { name: /Abrir menu de comandos/ })));
    await openMenu();
    const labels = screen.getAllByRole("option").map((o) => o.textContent ?? "");
    expect(labels[labels.findIndex((l) => / a luz /.test(l)) + 1]).toBe("Ligar os sons");
    await act(async () => fireEvent.change(screen.getByPlaceholderText("O que você procura?"), { target: { value: "som" } }));
    await act(async () => fireEvent.click(screen.getByRole("option", { name: "Ligar os sons" })));
    expect(localStorage.getItem("game-muted")).toBe("0");
    await act(() => new Promise<void>((r) => setTimeout(r, 30)));
    await openMenu();
    await act(async () => fireEvent.click(screen.getByRole("option", { name: "Desligar os sons" })));
    expect(localStorage.getItem("game-muted")).toBe("1");
    localStorage.removeItem("game-muted");
  });

  describe("on a phone", () => {
    const openMenu = async (locale: "pt" | "en") => {
      setup("iPhone", false, locale, true);
      await act(async () => fireEvent.click(screen.getByRole("button", { name: pickName(locale) })));
    };
    const pickName = (locale: "pt" | "en") => (locale === "pt" ? pt : en).cmd.open;

    it.each([
      ["pt", "Sons", "English", "/en", "Ligar os sons", "English version"],
      ["en", "Sounds", "Português", "/", "Turn sounds on", "Versão em português"],
    ] as const)("sounds and language are buttons above the list, not items of it (%s)", async (locale, sounds, language, href, soundItem, languageItem) => {
      await openMenu(locale);
      const sound = screen.getByRole("button", { name: sounds });
      const link = screen.getByRole("link", { name: new RegExp(`^${language}`) });
      expect(link.getAttribute("href")).toBe(href);
      expect(sound.compareDocumentPosition(screen.getByRole("listbox")) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      const items = screen.getAllByRole("option").map((o) => o.textContent);
      expect(items).not.toContain(soundItem);
      expect(items).not.toContain(languageItem);
      for (const button of [sound, link]) expect(button.querySelector(":scope > .btn-light")).toBeTruthy();
    });

    it("the sounds button turns them on with the menu still open", async () => {
      localStorage.removeItem("game-muted");
      await openMenu("pt");
      vi.stubGlobal("AudioContext", class { state = "running"; async resume() {} async suspend() {} });
      const sound = screen.getByRole("button", { name: "Sons" });
      await act(async () => fireEvent.click(sound));
      await act(() => new Promise<void>((r) => setTimeout(r, 30)));
      expect(sound.textContent).toContain("Ligados");
      expect(sound.getAttribute("aria-pressed")).toBe("true");
      await act(async () => fireEvent.click(sound));
      expect(sound.textContent).toContain("Desligados");
      localStorage.removeItem("game-muted");
    });

    it("Enter on one of them does not pick the highlighted item", async () => {
      await openMenu("pt");
      // cmdk prevents the default of an Enter it takes for itself, and the button would not be pressed
      const passed = fireEvent.keyDown(screen.getByRole("button", { name: "Sons" }), { key: "Enter" });
      expect(passed).toBe(true);
      expect(screen.getByRole("dialog")).toBeTruthy();
    });

    it("comes back closed when the browser returns to the page", async () => {
      await openMenu("pt");
      await act(async () => void window.dispatchEvent(Object.assign(new Event("pageshow"), { persisted: true })));
      expect(screen.queryByRole("dialog")).toBeNull();
    });
  });

  it("on a computer sounds and language stay in the list, with no buttons above it", async () => {
    setup("MacIntel", true);
    await act(async () => fireEvent.click(screen.getByRole("button", { name: /Abrir menu de comandos/ })));
    expect(document.querySelector(".cmd-tools")).toBeNull();
    const items = screen.getAllByRole("option").map((o) => o.textContent);
    expect(items).toEqual(expect.arrayContaining(["Ligar os sons", "English version"]));
  });

  it("names the portfolio without the accent on the English site", async () => {
    setup("MacIntel", true, "en");
    await act(async () => fireEvent.click(screen.getByRole("button", { name: /Open the command menu|command menu/i })));
    expect(screen.getByRole("option", { name: /^Portfolio: view code/ })).toBeTruthy();
    expect(screen.queryByRole("option", { name: /Portfólio/ })).toBeNull();
  });

  it("finds items typed without accents, and skips the portfolio's own live link", async () => {
    setup("MacIntel", true);
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Abrir menu de comandos (⌘K)" })));
    expect(screen.queryByRole("option", { name: /Portfólio: ver online/ })).toBeNull();
    expect(screen.getByRole("option", { name: /Portfólio: ver código/ })).toBeTruthy();
    await act(async () => fireEvent.change(screen.getByPlaceholderText("O que você procura?"), { target: { value: "curriculo" } }));
    const options = screen.getAllByRole("option").map((o) => o.textContent);
    expect(options.some((o) => o?.startsWith("Ver currículo"))).toBe(true);
    expect(options.some((o) => o?.startsWith("Baixar currículo"))).toBe(true);
  });

  it("typing a category lists only its group, and the rest of the search narrows it", async () => {
    setup("MacIntel", true);
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Abrir menu de comandos (⌘K)" })));
    const search = screen.getByPlaceholderText("O que você procura?");
    await act(async () => fireEvent.change(search, { target: { value: "projeto" } }));
    const projects = screen.getAllByRole("option").map((o) => o.textContent);
    // "Ir para Projetos" stays: its own label has the word
    expect(projects.filter((o) => o !== "Ir para Projetos").every((o) => / ver (online|código)$/.test(o ?? ""))).toBe(true);
    expect(projects.length).toBeGreaterThan(2);
    // cmdk keeps empty groups mounted, only hidden
    const shown = (heading: string) => !screen.getByText(heading).closest<HTMLElement>("[cmdk-group]")?.hidden;
    expect(shown("projeto")).toBe(true);
    expect(shown("ação")).toBe(false);
    await act(async () => fireEvent.change(search, { target: { value: "ações" } }));
    const actions = screen.getAllByRole("option").map((o) => o.textContent);
    expect(actions).toEqual(expect.arrayContaining(["Copiar e-mail", "Ver currículo"]));
    expect(actions.some((o) => o?.startsWith("Abrir"))).toBe(false);
    await act(async () => fireEvent.change(search, { target: { value: "projeto código" } }));
    expect(screen.getAllByRole("option").every((o) => o.textContent?.endsWith("ver código"))).toBe(true);
  });

  it("types the start of a category by hand, and a word that only starts with one does not list it", async () => {
    setup("MacIntel", true);
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Abrir menu de comandos (⌘K)" })));
    const search = screen.getByPlaceholderText("O que você procura?");
    const options = () => screen.queryAllByRole("option").map((o) => o.textContent);
    await act(async () => fireEvent.change(search, { target: { value: "lin" } }));
    expect(options()).toEqual(expect.arrayContaining(["Abrir LinkedIn", "Abrir GitHub", "Abrir X", "Abrir Instagram"]));
    await act(async () => fireEvent.change(search, { target: { value: "nav" } }));
    expect(options().filter((o) => o?.startsWith("Ir para")).length).toBeGreaterThan(2);
    await act(async () => fireEvent.change(search, { target: { value: "linkedin" } }));
    expect(options()).toEqual(["Abrir LinkedIn"]);
  });

  it("understands the English category names on the English site", async () => {
    setup("MacIntel", true, "en");
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Open command menu (⌘K)" })));
    const search = screen.getByPlaceholderText("What are you looking for?");
    const options = () => screen.queryAllByRole("option").map((o) => o.textContent ?? "");
    for (const word of ["project", "projects"]) {
      await act(async () => fireEvent.change(search, { target: { value: word } }));
      expect(options().filter((o) => !o.startsWith("Go to")).every((o) => / view (live|code)$/.test(o)), word).toBe(true);
      expect(options().length, word).toBeGreaterThan(2);
    }
    await act(async () => fireEvent.change(search, { target: { value: "navigation" } }));
    expect(options().filter((o) => o.startsWith("Go to")).length).toBeGreaterThan(2);
    await act(async () => fireEvent.change(search, { target: { value: "action" } }));
    expect(options()).toEqual(expect.arrayContaining(["Copy e-mail", "View résumé"]));
    expect(options().some((o) => o.startsWith("Open "))).toBe(false);
  });
});
