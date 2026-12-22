import { cleanup, render, waitFor } from "@testing-library/react";
import { useRef } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { RESIZE_SLACK, useRoom } from "./useRoom";

const mountRoom = vi.fn();
vi.mock("./room-scene", () => ({ mountRoom: (...a: unknown[]) => mountRoom(...a) }));
vi.mock("./room-palette", () => ({ readPalette: () => ({}) }));

const size = { w: 1440, h: 900 };
const box = { l: 0, r: 10, t: 0, b: 10 };
const LABEL = { top: "", name: "", flavor: "", weight: "" };

function Page({ onMount }: { onMount?: () => void }) {
  const root = useRef<HTMLDivElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const front = useRef<HTMLDivElement>(null);
  useRoom({ root, host, frontHost: front, measure: () => ({ text: box, bobby: box }), label: LABEL, onMount });
  return (
    <div
      ref={(el) => {
        root.current = el;
        if (el) {
          Object.defineProperty(el, "clientWidth", { configurable: true, get: () => size.w });
          Object.defineProperty(el, "clientHeight", { configurable: true, get: () => size.h });
        }
      }}
      data-testid="page"
    >
      <div ref={host} />
      <div ref={front} data-testid="front" />
    </div>
  );
}

const fakeRoom = () => ({ front: document.createElement("canvas"), dispose: vi.fn(), boxes: vi.fn(), setLit: vi.fn(), setBeam: vi.fn(), setBulb: vi.fn(), aim: vi.fn(), lamp: vi.fn(), render: vi.fn() });
const resize = (w: number, h: number) => {
  size.w = w;
  size.h = h;
  window.dispatchEvent(new Event("resize"));
};

describe("useRoom", () => {
  beforeEach(() => {
    size.w = 1440;
    size.h = 900;
    mountRoom.mockReset();
    // a browser with WebGL
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({ getExtension: () => ({ loseContext() {} }) } as never);
  });
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("builds the room once after the first paint and says so", async () => {
    mountRoom.mockImplementation(fakeRoom);
    const onMount = vi.fn();
    const { getByTestId } = render(<Page onMount={onMount} />);
    await waitFor(() => expect(getByTestId("page").dataset.room).toBe("on"));
    // the front of the pouf goes over Bobby
    expect(getByTestId("front").querySelectorAll("canvas")).toHaveLength(1);
    expect(mountRoom).toHaveBeenCalledTimes(1);
    expect(onMount).toHaveBeenCalledTimes(1);
    expect(getByTestId("page").querySelectorAll("canvas.nf-gl")).toHaveLength(1);
  });

  it("keeps the room when only a phone's address bar moves, and builds it again for a new width", async () => {
    const first = fakeRoom();
    mountRoom.mockImplementationOnce(() => first).mockImplementation(fakeRoom);
    const { getByTestId } = render(<Page />);
    await waitFor(() => expect(mountRoom).toHaveBeenCalledTimes(1));
    resize(1440, 900 - RESIZE_SLACK + 10);
    await new Promise((ok) => setTimeout(ok, 400));
    expect(mountRoom).toHaveBeenCalledTimes(1);
    resize(1280, 900);
    await waitFor(() => expect(mountRoom).toHaveBeenCalledTimes(2));
    expect(first.dispose).toHaveBeenCalled();
    expect(getByTestId("page").querySelectorAll("canvas.nf-gl")).toHaveLength(1);
  });

  it("drops a build that a newer one overtook while the fonts were loading", async () => {
    mountRoom.mockImplementation(fakeRoom);
    // the first build's fonts come at once; the next ones wait until released
    let release = () => {};
    const gate = new Promise<void>((ok) => (release = ok));
    let calls = 0;
    Object.defineProperty(document, "fonts", { configurable: true, value: { load: () => (calls++ === 0 ? Promise.resolve() : gate) } });
    render(<Page />);
    await waitFor(() => expect(mountRoom).toHaveBeenCalledTimes(1));
    resize(1000, 900);
    await waitFor(() => expect(calls).toBe(2));
    resize(900, 900);
    await waitFor(() => expect(calls).toBe(3));
    release();
    await new Promise((ok) => setTimeout(ok, 50));
    // only the newest build (900 px) made a room
    expect(mountRoom).toHaveBeenCalledTimes(2);
    expect(mountRoom.mock.calls[1][1]).toMatchObject({ W: 900 });
    Reflect.deleteProperty(document, "fonts");
  });

  it("throws away a room that a resize overtook while it was being made", async () => {
    const slow = fakeRoom();
    let finish: (r: ReturnType<typeof fakeRoom>) => void = () => {};
    mountRoom.mockImplementationOnce(() => new Promise((ok) => (finish = ok))).mockImplementation(fakeRoom);
    const { getByTestId } = render(<Page />);
    await waitFor(() => expect(mountRoom).toHaveBeenCalledTimes(1));
    resize(900, 900);
    await waitFor(() => expect(mountRoom).toHaveBeenCalledTimes(2));
    finish(slow);
    await waitFor(() => expect(slow.dispose).toHaveBeenCalled());
    expect(getByTestId("page").querySelectorAll("canvas.nf-gl")).toHaveLength(1);
  });

  it("keeps the plain room when the 3D fails to start", async () => {
    mountRoom.mockImplementation(() => {
      throw new Error("no context");
    });
    const { getByTestId } = render(<Page />);
    await waitFor(() => expect(mountRoom).toHaveBeenCalled());
    expect(getByTestId("page").dataset.room).toBeUndefined();
    expect(getByTestId("page").querySelector("canvas")).toBeNull();
  });

  it("never loads the 3D without WebGL", async () => {
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
    render(<Page />);
    await new Promise((ok) => setTimeout(ok, 400));
    expect(mountRoom).not.toHaveBeenCalled();
  });
});
