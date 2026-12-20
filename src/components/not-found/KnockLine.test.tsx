import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { KnockLine } from "./KnockLine";

describe("KnockLine", () => {
  it("keys every letter from start, in order, spaces included", () => {
    const { container } = render(<p><KnockLine text="não existe mais." start={1000} knocked={{}} words /></p>);
    const keys = [...container.querySelectorAll<HTMLElement>(".nf-letter")].map((l) => Number(l.dataset.key));
    // letters only: the two spaces stay plain text, so the line can break there
    expect(keys).toEqual([1000, 1001, 1002, 1004, 1005, 1006, 1007, 1008, 1009, 1011, 1012, 1013, 1014, 1015]);
    expect(container.querySelectorAll(".nf-word")).toHaveLength(3);
    expect(container.textContent).toBe("não existe mais.");
  });

  it("drops and turns a knocked letter in em, so it shrinks with the text", () => {
    const { container } = render(<p><KnockLine text="/en/egef" start={13} knocked={{ 14: [12, 24] }} /></p>);
    const e = container.querySelector<HTMLElement>('[data-key="14"]')!;
    expect(e.dataset.knocked).toBe("true");
    expect(e.style.getPropertyValue("--drop")).toBe("0.429em");
    expect(e.style.getPropertyValue("--tilt")).toBe("24deg");
    expect(container.querySelectorAll('[data-knocked="true"]')).toHaveLength(1);
  });
});
