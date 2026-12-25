import { render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { expect, it } from "vitest";
import pt from "@/messages/pt.json";
import type { Hint } from "../core/lesson";
import { KeyHint } from "./KeyHint";

const at = (...hints: Hint[]) => <NextIntlClientProvider locale="pt" messages={pt}><KeyHint hints={hints} /></NextIntlClientProvider>;
const shown = (c: HTMLElement) => [...c.querySelectorAll('.game-lesson[data-shown="true"] span')].map((s) => s.textContent);

it("says what each key does, and lets each one fade by itself", () => {
  const { container, rerender } = render(at());
  expect(container.innerHTML).toBe("");
  rerender(at("left", "right"));
  expect(shown(container)).toEqual([pt.game.doLeft, pt.game.doRight]);
  rerender(at("left"));
  expect(shown(container)).toEqual([pt.game.doLeft]);
  expect(container.querySelectorAll(".game-lesson")).toHaveLength(2); // the other is still fading
  rerender(at("jump"));
  expect(shown(container)).toEqual([pt.game.jump]);
  expect(screen.getByRole("img", { name: pt.game.jumpHint }).querySelectorAll("kbd")).toHaveLength(3);
});
