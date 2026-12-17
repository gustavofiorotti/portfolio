import { describe, expect, it } from "vitest";
import { categoryKeywords, plain, searchScore } from "./command-search";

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

describe("searchScore by category", () => {
  const item = (label: string, ...names: string[]) => (search: string) => searchScore(label, search, [plain(label), ...categoryKeywords(...names)]);
  const lucy = item("Lucy: ver online", "projeto", "project");
  const email = item("Copiar e-mail", "ação", "ações", "action");
  const siteLink = item("Copiar link do site", "ação", "action");
  const github = item("Abrir GitHub", "link", "link");

  it("the category name lists every item of it, in either language", () => {
    for (const search of ["projeto", "Projeto", "project", "proj", "projetos", " projeto "]) expect(lucy(search), search).toBeGreaterThan(0);
    for (const search of ["ação", "acao", "acoes", "action"]) expect(email(search), search).toBeGreaterThan(0);
    expect(email("projeto")).toBe(0);
  });

  it("the rest of the search narrows the category by label", () => {
    expect(lucy("projeto lucy")).toBeGreaterThan(0);
    expect(lucy("projeto online")).toBeGreaterThan(0);
    expect(lucy("projeto código")).toBe(0);
    expect(email("ação e-mail")).toBeGreaterThan(0);
    expect(email("ação tema")).toBe(0);
  });

  it("needs three letters before a prefix counts as a category", () => {
    // below that, only the label counts, as without categories
    expect(email("ac")).toBe(score("Copiar e-mail", "ac"));
    expect(lucy("pr")).toBe(score("Lucy: ver online", "pr"));
  });

  it("a word that only starts with the category does not list it", () => {
    const linkedin = item("Abrir LinkedIn", "link", "links", "link");
    expect(github("linkedin")).toBe(0);
    expect(github("linkx")).toBe(0);
    expect(lucy("projetor")).toBe(0);
    expect(linkedin("linkedin")).toBeGreaterThan(0);
  });

  it("takes the category's own plural without a plural name", () => {
    const actionOnly = item("Copiar e-mail", "ação");
    expect(actionOnly("acoes")).toBeGreaterThan(0);
    expect(github("links")).toBeGreaterThan(0);
  });

  it("a label that has the word still matches outside its category", () => {
    expect(github("link")).toBeGreaterThan(0);
    expect(siteLink("link")).toBeGreaterThan(0);
  });
});
