import type { GameView, LevelData } from "../core/types";
import { clamp, Dial, type Noise, type Stage } from "./synth";

/** How far away something still makes a noise, in meters. */
const EARSHOT = 13;
/** 1 next to him, 0 out of earshot. */
export const near = (distance: number, reach = EARSHOT) => clamp(1 - Math.abs(distance) / reach, 0, 1) ** 1.8;
/** Distance as the ear takes it: a floor between them hides more than the same meters along it. */
export const reachOf = (dx: number, dy: number) => Math.hypot(dx, Math.max(0, Math.abs(dy) - 1.5) * 2.2);
export const sideOf = (dx: number) => clamp(dx / 9, -0.8, 0.8);

type Loop = { level: { to: (value: number, now: number, glide?: number) => void }; pan: Dial; bend: Dial; quiver?: Dial; stop: (at: number) => void };
type Spec = { color: keyof Noise; filter: BiquadFilterType; freq: number; q: number; room: number; grit?: boolean; quiver?: number };

/** Silent for this many seconds, a loop leaves the graph: eleven of them running for nobody cost a phone dearly. */
const REST_AFTER = 1;

/** A sound that never ends, only turns up and down. `quiver` shakes its volume that many times a second. */
function loop(s: Stage, out: AudioNode, spec: Spec): Loop {
  const { ctx } = s;
  const src = ctx.createBufferSource();
  const filter = ctx.createBiquadFilter();
  const amp = ctx.createGain();
  const side = ctx.createStereoPanner();
  const send = ctx.createGain();
  const running: AudioScheduledSourceNode[] = [src];
  src.buffer = s.noise[spec.color];
  src.loop = true;
  filter.type = spec.filter;
  filter.frequency.value = spec.freq;
  filter.Q.value = spec.q;
  amp.gain.value = 0;
  send.gain.value = spec.room;
  let tail: AudioNode = src.connect(filter);
  if (spec.grit) {
    const shaper = ctx.createWaveShaper();
    shaper.curve = s.grit;
    tail = tail.connect(shaper);
  }
  let quiver: Dial | undefined;
  if (spec.quiver) {
    const shake = ctx.createGain();
    const lfo = ctx.createOscillator();
    const depth = ctx.createGain();
    shake.gain.value = 0.6;
    depth.gain.value = 0.4;
    lfo.frequency.value = spec.quiver;
    lfo.connect(depth).connect(shake.gain);
    lfo.start();
    running.push(lfo);
    tail = tail.connect(shake);
    quiver = new Dial(lfo.frequency);
  }
  tail.connect(amp).connect(side);
  side.connect(send);
  src.start(0, Math.random() * src.buffer.duration);
  const dial = new Dial(amp.gain, 0.045);
  let on = false;
  let silentSince = 0;
  const plug = (next: boolean) => {
    if (next === on) return;
    on = next;
    if (on) {
      side.connect(out);
      send.connect(s.wet);
    } else {
      side.disconnect(out);
      send.disconnect(s.wet);
    }
  };
  return {
    level: {
      to(value, now, glide) {
        if (value > 0) {
          silentSince = now;
          plug(true);
        } else if (now - silentSince > REST_AFTER) plug(false);
        dial.to(value, now, glide);
      },
    },
    pan: new Dial(side.pan),
    bend: new Dial(filter.frequency),
    quiver,
    stop: (at) => {
      running.forEach((n) => n.stop(at));
      send.disconnect();
    },
  };
}

/** Everything that goes on for as long as it lasts: dragging, rolling, sparking, doors, the dark. */
export function createLoops(s: Stage, out: AudioNode, level: LevelData) {
  const drag = loop(s, out, { color: "brown", filter: "bandpass", freq: 340, q: 0.7, room: 0.12, grit: true, quiver: 9 });
  const scrape = loop(s, out, { color: "crackle", filter: "bandpass", freq: 1250, q: 0.8, room: 0.1 });
  const sparks = loop(s, out, { color: "crackle", filter: "highpass", freq: 2100, q: 0.4, room: 0.25 });
  const arc = loop(s, out, { color: "white", filter: "bandpass", freq: 3400, q: 1.6, room: 0.2, quiver: 58 });
  const slab = loop(s, out, { color: "crackle", filter: "bandpass", freq: 720, q: 1.4, room: 0.12, quiver: 17 });
  const door = loop(s, out, { color: "brown", filter: "bandpass", freq: 260, q: 1.1, room: 0.3, grit: true, quiver: 13 });
  const roll = loop(s, out, { color: "brown", filter: "lowpass", freq: 420, q: 0.9, room: 0.2, grit: true, quiver: 4 });
  const dark = loop(s, out, { color: "brown", filter: "lowpass", freq: 160, q: 1.4, room: 0.3, grit: true, quiver: 5.5 });
  // the dark is somebody cleaning: a huge broom, stroke after stroke
  const broom = loop(s, out, { color: "pink", filter: "bandpass", freq: 1100, q: 0.7, room: 0.5, quiver: 0.8 });
  const fan = loop(s, out, { color: "pink", filter: "bandpass", freq: 620, q: 0.6, room: 0.25, quiver: 11 });
  const lift = loop(s, out, { color: "brown", filter: "bandpass", freq: 210, q: 4, room: 0.2, grit: true, quiver: 21 });
  const all = [drag, scrape, sparks, arc, slab, door, roll, dark, broom, fan, lift];

  /** The side the dark comes from. */
  let behind = -1;

  return {
    /** Returns how close the dark is: 0 when it is not after him, 1 when it touches him. */
    move(was: GameView, view: GameView, now: number) {
      const g = view.gufi;
      const dt = Math.max(1e-3, view.time - was.time);

      const effort = g.pushing && !g.dead ? clamp(Math.abs(g.x - was.gufi.x) / dt / 1.9, 0, 1) : 0;
      // only a bed: what one hears of it are the pulls, one a step (foley.drag)
      drag.level.to(effort * 0.08, now, effort ? 0.05 : 0.035);
      scrape.level.to(effort * 0.12, now, 0.05);
      drag.bend.to(290 + effort * 90 + Math.sin(view.time * 3.1) * 45, now);
      drag.pan.to(g.facing * 0.12, now);

      let low = 0, tall = 0, lowDx = 0, tallDx = 0;
      level.hazards.forEach((h, i) => {
        if (h.kind !== "sparks" || !view.hazards[i]?.active) return;
        const dx = h.x + h.w / 2 - g.x;
        const v = near(reachOf(dx, h.y - g.y));
        if (h.h > 1) { if (v > tall) [tall, tallDx] = [v, dx]; }
        else if (v > low) [low, lowDx] = [v, dx];
      });
      const zapDx = tall > low ? tallDx : lowDx;
      sparks.level.to(Math.max(low, tall) * 0.62, now, 0.02);
      sparks.pan.to(sideOf(zapDx), now);
      arc.level.to(tall * 0.075 + low * 0.028, now, 0.02);
      arc.bend.to(tall > low ? 2300 : 4200, now);
      arc.pan.to(sideOf(zapDx), now);

      let shaking = 0, shakeDx = 0;
      level.crumbles?.forEach((c, i) => {
        if (!view.crumbles[i]?.shaking) return;
        shakeDx = c.x + c.w / 2 - g.x;
        shaking = Math.max(shaking, near(reachOf(shakeDx, c.y - g.y)));
      });
      slab.level.to(shaking * 1.1, now, 0.02);
      slab.pan.to(sideOf(shakeDx), now);

      let moving = 0, doorDx = 0, opening = false;
      level.doors?.forEach((d, i) => {
        const change = (view.doors[i]?.open ?? 0) - (was.doors[i]?.open ?? 0);
        if (Math.abs(change) < 1e-4) return;
        doorDx = d.x + d.w / 2 - g.x;
        moving = Math.max(moving, near(reachOf(doorDx, d.y - g.y), 18));
        opening = change > 0;
      });
      door.level.to(moving * 0.36, now, 0.03);
      door.bend.to(opening ? 330 : 210, now);
      door.pan.to(sideOf(doorDx), now);

      let rolling = 0, rollDx = 0, turns = 1;
      level.rollers?.forEach((r, i) => {
        const ball = view.rollers[i];
        if (!ball?.active) return;
        const v = near(reachOf(ball.x - g.x, ball.y - g.y), 16);
        if (v <= rolling) return;
        [rolling, rollDx] = [v, ball.x - g.x];
        turns = r.speed / (Math.PI * 2 * r.r);
      });
      roll.level.to(rolling * 0.3, now, 0.06);
      roll.bend.to(240 + rolling * 520, now);
      roll.pan.to(sideOf(rollDx), now);
      roll.quiver?.to(clamp(turns * 2, 1.5, 9), now);

      let blow = 0, blowDx = 0, inside = false;
      level.fans?.forEach((f, i) => {
        if (!view.fans[i]?.active) return;
        const dx = f.x + f.w / 2 - g.x;
        const v = near(dx, 12) * near(g.y - clamp(g.y, f.y, f.y + f.h), 8);
        if (v <= blow) return;
        [blow, blowDx] = [v, dx];
        inside = Math.abs(dx) < f.w / 2 && g.y >= f.y - 0.5 && g.y <= f.y + f.h;
      });
      fan.level.to(blow * (inside ? 0.5 : 0.3), now, 0.14);
      fan.bend.to(inside ? 900 + clamp(g.vy, -4, 8) * 45 : 560, now, 0.15);
      fan.pan.to(sideOf(blowDx), now);

      let motor = 0, motorDx = 0;
      level.lifts?.forEach((l, i) => {
        const at = view.lifts[i], before = was.lifts[i];
        if (!at || !before || Math.hypot(at.x - before.x, at.y - before.y) < 1e-4) return;
        const v = near(Math.hypot(at.x + l.w / 2 - g.x, at.y - g.y), 12);
        if (v > motor) [motor, motorDx] = [v, at.x + l.w / 2 - g.x];
      });
      lift.level.to(motor * 0.2, now, 0.1);
      lift.pan.to(sideOf(motorDx), now);

      const gap = view.dark && !g.dead ? Math.max(0, (g.x - view.dark.x) * view.dark.dir) : null;
      if (view.dark) behind = -view.dark.dir;
      const dread = gap === null ? 0 : clamp(1 - gap / 16, 0.12, 1);
      const cut = gap === null ? 0.03 : 0.12;
      dark.level.to(dread ** 1.5 * 0.62, now, cut);
      dark.bend.to(120 + dread ** 2 * 520, now, 0.12);
      dark.quiver?.to(4 + dread * 6, now);
      dark.pan.to(behind * 0.45 * (1 - dread), now);
      broom.level.to(dread ** 1.5 * 0.4, now, cut);
      broom.bend.to(800 + dread * 1100, now);
      broom.quiver?.to(0.75 + dread * 0.6, now, 0.3);
      broom.pan.to(behind * 0.6 * (1 - dread * 0.8), now);
      return dread;
    },
    hush(now: number) {
      all.forEach((l) => l.level.to(0, now, 0.03));
    },
    stop: (at: number) => all.forEach((l) => l.stop(at)),
  };
}

