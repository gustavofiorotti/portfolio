import { describe, expect, it } from "vitest";
import { localeFromPath, notFoundLocaleScript } from "./locale";

describe("404 locale", () => {
  it("is EN only for paths under /en", () => {
    expect(localeFromPath("/en")).toBe("en");
    expect(localeFromPath("/en/projetos")).toBe("en");
    expect(localeFromPath("/english")).toBe("pt");
    expect(localeFromPath("/projetos/antigo")).toBe("pt");
    expect(localeFromPath("/")).toBe("pt");
  });

  it("marks <html> before paint with the same rule", () => {
    window.history.pushState({}, "", "/en/nada");
    new Function(notFoundLocaleScript)();
    expect(document.documentElement.dataset.locale).toBe("en");
    expect(document.documentElement.lang).toBe("en");
    expect(document.title).toBe("Page not found · gus.poke.site");
    window.history.pushState({}, "", "/nada");
    new Function(notFoundLocaleScript)();
    expect(document.documentElement.dataset.locale).toBe("pt");
    expect(document.documentElement.lang).toBe("pt-BR");
  });
});
