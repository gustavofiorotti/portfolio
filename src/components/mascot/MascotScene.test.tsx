import { render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

// the Canvas the scene asks for, with its props (nothing is drawn: jsdom has no WebGL)
const canvasProps = vi.hoisted(() => [] as Record<string, unknown>[]);
vi.mock("@react-three/fiber", () => ({
  Canvas: (props: Record<string, unknown>) => {
    canvasProps.push(props);
    return null;
  },
  useFrame: () => {},
  useThree: () => undefined,
}));

import MascotScene from "./MascotScene";

const ref = <T,>(current: T) => ({ current });

const show = (phone: boolean) => {
  canvasProps.length = 0;
  render(
    <MascotScene
      dark={false}
      onToggle={() => {}}
      press={ref({ pending: 0, at: 0, lastAsk: -Infinity })}
      pointer={ref({ x: 0, y: 0, lastMove: 0, speed: 0 })}
      still={false}
      th={ref({} as never)}
      anchor={ref({ x: 0, y: 0 })}
      layout={ref({} as never)}
      onBehind={() => {}}
      greet={ref(0)}
      phone={phone}
    />,
  );
};

describe("MascotScene", () => {
  // R3F resets its clock to 0 on every frameloop change, which left the scene's deadlines in the
  // future after a hidden tab came back (Bobby stuck at the switch, 13/12): the loop stays on demand
  it("always renders on demand, never pausing the frame loop", () => {
    show(false);
    expect(canvasProps.length).toBeGreaterThan(0);
    for (const props of canvasProps) expect(props.frameloop).toBe("demand");
  });
  // Safari's bar fires a resize per frame while the page scrolls: measured with a gesture's scale on
  // him, each one resized the canvas (17 times on an iPhone, 23/12)
  it("on phones sizes the canvas by its layout, never by the scale of a gesture", () => {
    show(true);
    expect(canvasProps[0].resize).toEqual({ scroll: false, offsetSize: true });
  });
});
