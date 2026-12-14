import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { GithubHandle } from "./GithubHandle";

describe("GithubHandle", () => {
  it("opens the profile in a new tab and reads as @user", () => {
    render(<GithubHandle href="https://github.com/someone" user="someone" />);
    const link = screen.getByRole("link");
    expect(link.getAttribute("href")).toBe("https://github.com/someone");
    expect(link.getAttribute("target")).toBe("_blank");
    expect(link.textContent).toContain("someone ↗");
    expect(link.querySelector(".gh-handle-at")?.textContent).toBe("@");
  });

  it("keeps the github.com/ it morphs into out of the accessible name, one letter per span", () => {
    render(<GithubHandle href="https://github.com/someone" user="someone" />);
    const host = document.querySelector(".gh-handle-host")!;
    expect(host.getAttribute("aria-hidden")).toBe("true");
    expect([...host.children].map((c) => c.textContent).join("")).toBe("github.com/");
  });
});
