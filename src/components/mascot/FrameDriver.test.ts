import { describe, expect, it } from "vitest";
import { idleGap, isBusy } from "./FrameDriver";

const ref = <T,>(current: T) => ({ current });
const calm = () => ({
  pointer: ref({ lastMove: -1e9 }),
  press: ref({ pending: 0, at: -1e9 } as never),
  th: ref({ mode: "home" } as never),
  layout: ref({ moving: false } as never),
  greet: ref(0),
});

describe("Bobby's frame driver", () => {
  it("is idle when nothing happens, busy on a recent pointer move or a throw", () => {
    const s = calm();
    expect(isBusy(s, 10_000)).toBe(false);
    s.pointer.current.lastMove = 9_000;
    expect(isBusy(s, 10_000)).toBe(true);
    const t = calm();
    t.th.current = { mode: "flying" } as never;
    expect(isBusy(t, 10_000)).toBe(true);
  });
  it("idles at about 24 fps, once a second with reduced motion", () => {
    expect(idleGap(false)).toBeCloseTo(1000 / 24);
    expect(idleGap(true)).toBe(1000);
  });
});
