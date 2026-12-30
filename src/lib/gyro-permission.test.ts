import { afterEach, describe, expect, it, vi } from "vitest";
import { armGyroOnTap, canListenToGyro, gyroAccess, onGyroGranted, requestGyro, resetGyroAccess } from "./gyro-permission";

const g = globalThis as unknown as { DeviceOrientationEvent?: unknown };
const original = g.DeviceOrientationEvent;

function fakeDOE(requestPermission?: () => Promise<string>) {
  g.DeviceOrientationEvent = Object.assign(function DeviceOrientationEvent() {}, requestPermission ? { requestPermission } : {});
}

afterEach(() => {
  g.DeviceOrientationEvent = original;
  resetGyroAccess();
});

describe("gyro permission", () => {
  it("Android: free, no prompt", async () => {
    fakeDOE();
    expect(gyroAccess()).toBe("free");
    expect(canListenToGyro()).toBe(true);
    expect(await requestGyro()).toBe(true);
  });

  it("no DeviceOrientationEvent: none", async () => {
    delete g.DeviceOrientationEvent;
    expect(gyroAccess()).toBe("none");
    expect(await requestGyro()).toBe(false);
  });

  it("iOS: asks once, then every waiting card starts", async () => {
    const ask = vi.fn(() => Promise.resolve("granted"));
    fakeDOE(ask);
    expect(gyroAccess()).toBe("ask");
    expect(canListenToGyro()).toBe(false);
    const a = vi.fn();
    const b = vi.fn();
    onGyroGranted(a);
    const stopB = onGyroGranted(b);
    stopB();
    const [r1, r2] = await Promise.all([requestGyro(), requestGyro()]);
    expect(r1 && r2).toBe(true);
    expect(ask).toHaveBeenCalledTimes(1);
    expect(a).toHaveBeenCalledTimes(1);
    expect(b).not.toHaveBeenCalled();
    expect(gyroAccess()).toBe("granted");
    expect(canListenToGyro()).toBe(true);
  });

  it("iOS: denied or failed prompt keeps scroll-only tilt", async () => {
    fakeDOE(() => Promise.reject(new Error("no sensor")));
    expect(await requestGyro()).toBe(false);
    expect(gyroAccess()).toBe("denied");
    expect(canListenToGyro()).toBe(false);
  });
});

describe("armGyroOnTap", () => {
  const setup = (requestPermission: () => Promise<string>) => {
    fakeDOE(requestPermission);
    document.body.innerHTML = `<section id="topo"><p id="hero">h</p><dialog open><div id="cv">cv</div></dialog></section><section id="sobre"><p id="about">s</p></section>
      <section id="projetos"><a id="link"><span id="in">x</span></a><button id="btn">b</button><p id="body">t</p></section>`;
    armGyroOnTap();
    armGyroOnTap();
  };
  const send = async (type: string, id: string) => {
    document.getElementById(id)!.dispatchEvent(new Event(type, { bubbles: true }));
    await new Promise((done) => setTimeout(done));
  };

  it("asks on the first tap among the projects outside links and buttons, once", async () => {
    const ask = vi.fn(() => Promise.resolve("granted"));
    setup(ask);
    for (const id of ["in", "btn", "hero", "cv", "about"]) await send("click", id);
    expect(ask).not.toHaveBeenCalled();
    await send("click", "body");
    await send("click", "body");
    expect(ask).toHaveBeenCalledTimes(1);
  });

  it("the end of a scroll asks nothing, and the tap after it does", async () => {
    const ask = vi.fn(() => Promise.resolve("denied"));
    setup(ask);
    await send("touchend", "body");
    expect(ask).not.toHaveBeenCalled();
    await send("click", "body");
    await send("click", "body");
    expect(ask).toHaveBeenCalledTimes(1);
    expect(gyroAccess()).toBe("denied");
  });

  it("refused by Safari without the prompt: not an answer, the next tap asks again", async () => {
    const ask = vi.fn(() => Promise.resolve("granted")).mockRejectedValueOnce(new DOMException("needs a gesture", "NotAllowedError"));
    setup(ask);
    const card = vi.fn();
    onGyroGranted(card);
    await send("click", "body");
    expect(gyroAccess()).toBe("ask");
    expect(card).not.toHaveBeenCalled();
    await send("click", "body");
    expect(gyroAccess()).toBe("granted");
    expect(card).toHaveBeenCalledTimes(1);
  });
});
