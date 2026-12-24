import { render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { expect, it } from "vitest";
import pt from "@/messages/pt.json";
import { KeyHint } from "./KeyHint";
import type { Hint } from "./useGame";

const at = (hint: Hint) => <NextIntlClientProvider locale="pt" messages={pt}><KeyHint hint={hint} /></NextIntlClientProvider>;

it("shows every key that works, and stays to fade away when it is no longer needed", () => {
  const { container, rerender } = render(at(null));
  expect(container.innerHTML).toBe("");
  rerender(at("jump"));
  expect(screen.getByRole("img", { name: pt.game.jumpHint })).toBeTruthy();
  expect(container.querySelectorAll("kbd")).toHaveLength(7);
  expect([...container.querySelectorAll('kbd[data-on="true"]')].map((k) => k.textContent)).toEqual(["", "W", ""]);
  rerender(at(null));
  expect(container.querySelector(".game-keys")?.getAttribute("data-shown")).toBe("false");
});
