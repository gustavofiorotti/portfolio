import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, expect, it } from "vitest";
import pt from "@/messages/pt.json";
import { createPresses } from "../input/presses";
import { TouchPad } from "./TouchPad";

afterEach(cleanup);

const open = () => {
  const presses = { current: createPresses() };
  const view = render(
    <NextIntlClientProvider locale="pt" messages={pt} timeZone="America/Sao_Paulo"><TouchPad hints={[]} presses={presses} /></NextIntlClientProvider>,
  );
  const key = (name: string) => screen.getByLabelText(name);
  return { ...view, presses, jump: key(pt.game.jump), left: key(pt.game.left) };
};

// jsdom measures everything as zero: the middle of the arrows is x = 0
it("walks where the thumb slides, and jumps with the other one meanwhile", () => {
  const { presses, left, jump } = open();
  fireEvent.pointerDown(left, { pointerId: 1, clientX: -30 });
  expect(presses.current.take()).toEqual({ left: true, right: false, jump: false });
  fireEvent.pointerMove(left, { pointerId: 1, clientX: 30 });
  fireEvent.pointerDown(jump, { pointerId: 2 });
  expect(presses.current.take()).toEqual({ left: false, right: true, jump: true });
  fireEvent.pointerUp(jump, { pointerId: 2 });
  fireEvent.pointerUp(left, { pointerId: 1 });
  expect(presses.current.take()).toEqual({ left: false, right: false, jump: false });
});

it("leaves nothing pressed when it goes away under the fingers", () => {
  const { presses, left, unmount } = open();
  fireEvent.pointerDown(left, { pointerId: 1, clientX: -30 });
  unmount();
  expect(presses.current.take().left).toBe(false);
});
