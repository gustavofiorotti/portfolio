import { afterEach, beforeEach, expect, it, vi } from "vitest";

const outputs: unknown[] = [];
const heard: unknown[] = [];
vi.mock("./engine", () => ({ createEngine: (_: unknown, out: unknown) => (outputs.push(out), { play: (n: string) => heard.push(n), mute() {}, hush() {} }) }));
vi.mock("@/game/audio/engine", () => ({ createEngine: (_: unknown, out: unknown) => (outputs.push(out), { cue: (n: string) => heard.push(n), start() {}, stop() {}, frame() {}, master: { to() {} } }) }));

const device = { name: "device" };
const made: { gain: { value: number }; to: unknown }[] = [];
class FakeContext {
  state = "running";
  currentTime = 0;
  destination = device;
  createGain() {
    const node = { gain: { value: 1 }, to: null as unknown, connect(o: unknown) { node.to = o; } };
    made.push(node);
    return node;
  }
  async resume() {}
  async suspend() {}
}

const webdriver = (on: boolean) => Object.defineProperty(navigator, "webdriver", { value: on, configurable: true });

/** Opens the page at `address`, turns the sounds on, and makes the site and the game play one each. */
async function visit(address: string) {
  vi.resetModules();
  history.replaceState(null, "", address);
  const site = await import("./index");
  const { gameAudio } = await import("@/game/audio");
  // the page goes on to another address before anything is heard
  history.replaceState(null, "", "/");
  const stop = site.armSound();
  gameAudio.arm();
  site.setSound(true);
  window.dispatchEvent(new Event("pointerup"));
  await vi.waitFor(() => expect(outputs).toHaveLength(2));
  site.play("switch");
  gameAudio.cue("land");
  gameAudio.stop();
  stop();
}

beforeEach(() => {
  localStorage.clear();
  outputs.length = heard.length = made.length = 0;
  webdriver(false);
  vi.stubGlobal("AudioContext", FakeContext);
});
afterEach(() => {
  vi.unstubAllGlobals();
  Reflect.deleteProperty(navigator, "webdriver");
  history.replaceState(null, "", "/");
});

it.each(["/", "/?mudo=0", "/?jogo=5"])("a visitor at %s hears the site and the game straight from the device", async (address) => {
  await visit(address);
  expect(outputs).toEqual([device, device]);
  expect(made).toEqual([]);
});

it.each([["driven by a script", "/", true], ["with ?mudo=1", "/?jogo=5&mudo=1", false]])("a page %s plays everything into a shut output", async (_, address, driven) => {
  webdriver(driven);
  await visit(address);
  expect(made).toHaveLength(2);
  expect(outputs).toEqual(made);
  for (const node of made) expect(node).toMatchObject({ gain: { value: 0 }, to: device });
  // the sounds are still asked for: a test can go on checking them
  expect(heard).toEqual(expect.arrayContaining(["switch", "land"]));
});

it("?mudo=1 stores nothing", async () => {
  vi.resetModules();
  history.replaceState(null, "", "/?mudo=1");
  const site = await import("./index");
  await import("@/game/audio");
  site.armSound()();
  window.dispatchEvent(new Event("pointerup"));
  expect(localStorage).toHaveLength(0);
  expect(site.soundChosen()).toBe(false);
});
