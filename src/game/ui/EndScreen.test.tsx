import { cleanup, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, expect, it } from "vitest";
import pt from "@/messages/pt.json";
import { EndScreen } from "./EndScreen";

afterEach(cleanup);

it.each([[0, 0], [5, 5], [12, 12]])("shows a whole biscuit for each token he brought (%i)", (tokens, lit) => {
  const { container } = render(
    <NextIntlClientProvider locale="pt" messages={pt} timeZone="America/Sao_Paulo">
      <EndScreen tokens={tokens} total={12} onAgain={() => {}} onExit={() => {}} />
    </NextIntlClientProvider>,
  );
  expect(screen.getByRole("img", { name: `${tokens} de 12 tokens` })).not.toBeNull();
  expect(container.querySelectorAll('[data-on="true"]')).toHaveLength(lit);
});
