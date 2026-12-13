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

describe("MascotScene", () => {
  // R3F resets its clock to 0 on every frameloop change, which left the scene's deadlines in the
  // future after a hidden tab came back (Bobby stuck at the switch, 13/12): the loop stays on demand
  it("always renders on demand, never pausing the frame loop", () => {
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
      />,
    );
    expect(canvasProps.length).toBeGreaterThan(0);
    for (const props of canvasProps) expect(props.frameloop).toBe("demand");
  });
});
