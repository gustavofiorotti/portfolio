import { act, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { setGameOpen } from "./game-open";
import { HomeMascot } from "./HomeMascot";

vi.mock("@/components/mascot/MascotStage", () => ({ MascotStage: () => <p>bobby</p> }));

it("takes Bobby away while the game is open and brings him back after", () => {
  render(<HomeMascot />);
  expect(screen.queryByText("bobby")).not.toBeNull();
  act(() => setGameOpen(true));
  expect(screen.queryByText("bobby")).toBeNull();
  act(() => setGameOpen(false));
  expect(screen.queryByText("bobby")).not.toBeNull();
});
