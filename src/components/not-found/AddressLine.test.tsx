import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { AddressLine, addressParts } from "./AddressLine";

describe("addressParts", () => {
  it("splits the address only before each /", () => {
    expect(addressParts("gus.poke.site/projetos/antigo")).toEqual(["gus.poke.site", "/projetos", "/antigo"]);
    expect(addressParts("gus.poke.site/")).toEqual(["gus.poke.site", "/"]);
  });
});

describe("AddressLine", () => {
  afterEach(cleanup);

  it("keeps each part whole, the host in its own colour, and keys the letters in order", () => {
    const { container } = render(<AddressLine path="/projetos/antigo" knocked={{}} />);
    const parts = [...container.querySelectorAll(".nf-part")];
    expect(parts.map((p) => p.textContent)).toEqual(["gus.poke.site", "/projetos", "/antigo"]);
    expect(parts[0].classList.contains("nf-host")).toBe(true);
    const keys = [...container.querySelectorAll<HTMLElement>(".nf-letter")].map((l) => Number(l.dataset.key));
    expect(keys).toEqual([...Array(29).keys()]);
  });

  it("sizes the line by the address's length", () => {
    const { container } = render(<AddressLine path="/x" knocked={{}} />);
    expect((container.firstChild as HTMLElement).style.getPropertyValue("--chars")).toBe("15");
  });
});
