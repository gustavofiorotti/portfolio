import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import pt from "@/messages/pt.json";
import { projects, type Project } from "@/lib/projects";
import { ProjectCard } from "./ProjectCard";
import { isBroken } from "./ProjectMedia";

const juridique = projects.find((p) => p.id === "juridique")!;

function renderCard(project: Project, item: Partial<Record<"period" | "desc" | "alt", string>> = {}) {
  const messages = structuredClone(pt);
  Object.assign(messages.projects.items[project.id], item);
  return render(
    <NextIntlClientProvider locale="pt" messages={messages}>
      <ProjectCard project={project} />
    </NextIntlClientProvider>,
  );
}

describe("ProjectCard (worst-case texts)", () => {
  beforeEach(() => vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener() {}, removeEventListener() {} })));
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("clamps the title to 2 lines and the description to 4 in two columns (8 in one), breaking long words", () => {
    const { container } = renderCard(juridique, { desc: "https://example.com/" + "a".repeat(300) });
    const h3 = container.querySelector("h3")!;
    expect(h3.className).toContain("line-clamp-2");
    expect(h3.className).toContain("wrap-anywhere");
    const p = container.querySelector("p")!;
    expect(p.className).toContain("line-clamp-8");
    expect(p.className).toContain("@min-[984px]/projects:line-clamp-4");
    expect(p.className).toContain("wrap-anywhere");
  });

  it("lets the period wrap below the title instead of cutting it", () => {
    renderCard(juridique, { period: "janeiro de 2024 a dezembro de 2026 (em andamento)" });
    const period = screen.getByText("janeiro de 2024 a dezembro de 2026 (em andamento)");
    expect(period.className).not.toContain("whitespace-nowrap");
    expect(period.parentElement!.className).toContain("flex-wrap");
  });

  it("leaves out an empty description and an empty period", () => {
    const { container } = renderCard(juridique, { desc: "", period: " " });
    expect(container.querySelector("p")).toBeNull();
    expect(container.querySelector("h3")!.nextElementSibling).toBeNull();
  });

  it("shows the project's name when the image fails to load", () => {
    const { container } = renderCard(juridique, { alt: "Tela do Juridique" });
    const img = container.querySelector("img")!;
    expect(img.getAttribute("width")).toBe("1120");
    expect(img.getAttribute("height")).toBe("630");
    fireEvent.error(img);
    expect(container.querySelector("img")).toBeNull();
    expect(screen.getByRole("img", { name: "Tela do Juridique" }).textContent).toBe(juridique.name);
  });

  it("treats an image that failed before hydration as broken", () => {
    const img = document.createElement("img");
    Object.defineProperty(img, "complete", { value: true, configurable: true });
    Object.defineProperty(img, "naturalWidth", { value: 0, configurable: true });
    expect(isBroken(img)).toBe(true);
    Object.defineProperty(img, "naturalWidth", { value: 1120 });
    expect(isBroken(img)).toBe(false);
    expect(isBroken(null)).toBe(false);
  });

  it("replaces only the theme variant that failed", () => {
    const banestes = projects.find((p) => p.id === "banestes")!;
    const { container } = renderCard(banestes);
    const [light, dark] = container.querySelectorAll("img");
    fireEvent.error(dark);
    expect(container.querySelector("img")).toBe(light);
    expect(container.querySelector('[role="img"]')!.className).toContain("theme-dark-only");
  });
});
