import { describe, expect, it } from "vitest";
import { plain, searchScore } from "./command-search";

const score = (label: string, search: string) => searchScore(label, search, [plain(label)]);

describe("searchScore", () => {
  it("does not let repeated letters match a single one", () => {
    expect(score("Apagar a luz (tema escuro)", "zzzz")).toBe(0);
    expect(score("Apagar a luz (tema escuro)", "zz")).toBe(0);
    expect(score("juridiQue: ver código", "qq")).toBe(0);
  });

  it("keeps the matches people type", () => {
    for (const [label, search] of [
      ["Apagar a luz (tema escuro)", "luz"],
      ["Apagar a luz (tema escuro)", "tema"],
      ["Ver currículo", "curriculo"],
      ["Ver currículo", "currículo"],
      ["Mão na Obra: ver código", "codigo"],
      ["Abrir GitHub", "git"],
      ["Abrir X", "x"],
      ["Baixar currículo (PDF)", "PDF"],
    ]) {
      expect(score(label, search), `${search} in ${label}`).toBeGreaterThan(0.5);
    }
  });

  it("an empty search matches everything, as in cmdk", () => {
    expect(score("Abrir X", "")).toBeGreaterThan(0);
  });
});
