import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PhoneStage } from "./PhoneStage";
import { createThrow } from "./throw";
import type { Layout } from "./ViewRig";

beforeEach(() => vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} }));
afterEach(() => (cleanup(), void vi.unstubAllGlobals()));

describe("PhoneStage", () => {
  const setup = (shown: boolean, plain = false, onPress = vi.fn()) => {
    const layout = { current: {} as Layout };
    const { container } = render(
      <PhoneStage layout={layout} anchor={{ current: { x: 0, y: 0 } }} th={{ current: createThrow() }} shown={shown} plain={plain} still={false} tuck={false} dark label="luz" title="luz" onPress={onPress}>
        {null}
      </PhoneStage>,
    );
    return { container, layout, onPress };
  };
  it("the bulb is the switch; a tap on his body is not", () => {
    const { container, onPress } = setup(true);
    fireEvent.click(container.querySelector(".bobby-pad")!);
    expect(onPress).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "luz" }));
    expect(onPress).toHaveBeenCalledOnce();
  });
  it("without the 3D only the bulb takes touches", () => {
    const { container } = setup(false, true);
    expect(container.querySelector(".bobby-pad")).toBeNull();
    expect(screen.getByRole("button", { name: "luz" })).toBeTruthy();
  });
  it("while the 3D is on its way nothing shows: he and his bulb come in together", () => {
    const { container } = setup(false);
    expect(screen.queryByRole("button")).toBeNull();
    expect(container.querySelector(".mascot-bulb")).toBeNull();
  });
  it("tells the scene which box to move", () => {
    const { container, layout } = setup(true);
    expect(layout.current.phone?.box).toBe(container.querySelector(".bobby-box"));
  });
});
