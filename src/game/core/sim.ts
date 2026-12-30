import { createMachines, inFan, machineSolids, pressOn, publishMachines, rollerHits, rollOn, shatter, startFrom, stepChase, stepMachines, wholeCrumbles, windUnder, type Machines } from "./machines";
import { isOn, type Ride } from "./lifts";
import { overlaps, sweep } from "./physics";
import { buttShapes, stepShapes } from "./shapes";
import * as T from "./tuning";
import { reunionOf } from "./reunion";
import type { Fate, GameView, Hazard, LevelData, Rect } from "./types";

export type Input = { left: boolean; right: boolean; jump: boolean };
export const NO_INPUT: Input = { left: false, right: false, jump: false };

type Box = Rect & { id: string; vy: number; /** Seconds it has been lying where it is no use to anyone. */ astray: number };

export type Sim = {
  level: LevelData;
  view: GameView;
  boxes: Box[];
  /** Where each box was a step ago. */
  lay: number[];
  machines: Machines;
  checkpoint: number;
  /** Circuits as they were at the checkpoint: coming back finds them that way. */
  circuits: string[];
  coyote: number;
  buffer: number;
  jumpHeld: boolean;
  /** Rising because of a jump whose button is still down. */
  rising: boolean;
  risingFor: number;
  happyFor: number;
  /** Seconds he has been without a box he left behind (`LevelData.strands`). */
  strandedFor: number;
  /** Seconds since Gufi reached Bobby; null while he is on his way. */
  endingFor: number | null;
};

const spawnBoxes = (level: LevelData): Box[] => level.boxes.map((b) => ({ ...b, vy: 0, astray: 0 }));

/** Out of the stretch it was made for: nothing there needs it, and there may be no way to get behind it. */
function strayed(level: LevelData, box: Box, i: number): boolean {
  const home = level.boxes[i].x + box.w / 2;
  const own = level.sections.find((s) => home >= s.fromX && home < s.toX);
  return !!own && (box.x + box.w < own.fromX - T.STRAYED || box.x > own.toX + T.STRAYED);
}

export const hazardActive = (h: Hazard, time: number) =>
  h.period === undefined || (time + (h.phase ?? 0)) % h.period < (h.onFor ?? h.period / 2);

export function createSim(level: LevelData, { dark = false } = {}): Sim {
  const sim: Sim = {
    level,
    boxes: spawnBoxes(level),
    lay: [],
    machines: createMachines(level),
    checkpoint: 0,
    circuits: [],
    coyote: 0,
    buffer: 0,
    jumpHeld: false,
    rising: false,
    risingFor: 0,
    happyFor: 0,
    strandedFor: 0,
    endingFor: null,
    view: {
      time: 0,
      gufi: {
        ...level.start, vx: 0, vy: 0, facing: 1, grounded: true, landSpeed: 0, sinceLand: 10,
        pushing: false, mood: dark ? "scared" : "calm", dead: false, fate: "fall", deadFor: 0, load: 0,
      },
      boxes: [],
      tokens: level.tokens.map((t) => ({ id: t.id, taken: false })),
      hazards: [],
      crumbles: [],
      doors: [],
      plates: [],
      rollers: [],
      dark: null,
      siege: null,
      fans: [],
      lifts: [],
      switches: [],
      phantoms: [],
      veils: [],
      docks: [],
      tubes: [],
      morphs: [],
      bobby: { mood: "sad", joy: 0, since: -1 },
      ending: 0,
      light: dark ? 0 : 1,
      stranded: false,
      respawns: 0,
    },
  };
  publish(sim);
  return sim;
}

/** Copy for the renderer. Only these change in place: `publish` makes every other list anew each step. */
export const snapshot = ({ view }: Sim): GameView => ({
  ...view, gufi: { ...view.gufi }, bobby: { ...view.bobby }, tokens: view.tokens.map((t) => ({ ...t })),
});

export const tokensTaken = (sim: Sim) => sim.view.tokens.filter((t) => t.taken).length;

/** Back to the last checkpoint, with every box and machine as it started, so nothing can block the way for good. */
export function respawn(sim: Sim) {
  const at = sim.level.checkpoints[sim.checkpoint] ?? sim.level.start;
  sim.boxes = spawnBoxes(sim.level);
  sim.machines = createMachines(sim.level, sim.circuits, sim.machines.shattered, sim.machines.woken);
  startFrom(sim.level, sim.machines, at);
  sim.coyote = sim.buffer = sim.strandedFor = 0;
  sim.rising = sim.view.stranded = false;
  Object.assign(sim.view.gufi, {
    x: at.x, y: at.y, vx: 0, vy: 0, facing: ("facing" in at && at.facing) || 1, grounded: true, pushing: false, dead: false, deadFor: 0, mood: "calm",
  });
  sim.view.respawns += 1;
}

const approach = (v: number, to: number, by: number) => (v < to ? Math.min(to, v + by) : Math.max(to, v - by));

const bodyOf = (sim: Sim): Rect => {
  const { x, y } = sim.view.gufi;
  return { x: x - T.GUFI.w / 2, y, ...T.GUFI };
};

export function step(sim: Sim, input: Input) {
  const { view, level } = sim;
  const g = view.gufi;
  view.time += T.STEP;
  g.sinceLand += T.STEP;

  const pressed = input.jump && !sim.jumpHeld;
  sim.jumpHeld = input.jump;

  if (view.light < 1) {
    const pace = Math.abs(g.vx) > 0.5 ? T.LIGHT_WALKING : 1;
    view.light = Math.min(1, view.light + (pace * T.STEP) / T.LIGHT_TIME);
  }

  if (g.dead) {
    const last = T.DEAD_TIME[g.fate];
    g.deadFor += T.STEP;
    // seen before, and in a hurry
    if (pressed && g.deadFor > T.DEAD_LEAST) g.deadFor = Math.max(g.deadFor, last - T.DEAD_REST);
    rollOn(sim.machines);
    // so does what came down on him, to the floor
    if (g.fate === "box") {
      ride(sim, pressOn(level, sim.machines, sim.boxes));
      moveBoxes(sim, false);
    }
    if (g.deadFor >= last) respawn(sim);
    publish(sim);
    return;
  }

  const ending = sim.endingFor !== null;
  let squashed = false;
  const onHim = (by: Rect, dy: number) => {
    const met = comeDown(sim, by, dy);
    squashed ||= met === "crushed";
    return met !== "waits";
  };
  const rides = stepMachines(level, sim.machines, [bodyOf(sim), ...sim.boxes], onHim);
  squashed = ride(sim, rides) || squashed;
  const others = [...level.solids, ...sim.boxes];
  g.y += stepShapes(level, sim.machines.shapes, view.time, bodyOf(sim), g.vx, g.vy, others);
  const struck = (moveBoxes(sim) || squashed) && !ending;
  if (!struck) moveGufi(sim, ending ? NO_INPUT : input, pressed && !ending);

  const body = bodyOf(sim);
  // only his fur brushes the edge of the sparks: that is forgiven
  const skin = { ...body, x: body.x + T.FUR, w: body.w - T.FUR * 2 };
  const caught = !ending && stepChase(level, sim.machines, g.x, g.y);
  const hazard = level.hazards.find((h) => hazardActive(h, view.time) && overlaps(skin, h));
  const fate: Fate | null = struck ? "box"
    : caught ? "dark"
    : hazard ? (hazard.kind === "sparks" ? "shock" : "fall")
    : level.rollers.some((r, i) => rollerHits(r, sim.machines.rollers[i], body)) ? "crush"
    : g.y < T.FALL_LIMIT ? "fall" : null;
  if (fate) {
    Object.assign(g, { dead: true, fate, deadFor: 0, vx: 0, vy: 0, pushing: false, mood: "scared" });
    publish(sim);
    return;
  }

  level.tokens.forEach((t, i) => {
    if (view.tokens[i].taken || Math.hypot(t.x - g.x, t.y - (g.y + T.GUFI.h / 2)) > T.TOKEN_REACH) return;
    view.tokens[i].taken = true;
    sim.happyFor = T.HAPPY_TIME;
  });
  level.checkpoints.forEach((c, i) => {
    const past = (g.x - c.x) * (c.facing ?? 1);
    // by height too: a side way over or under a checkpoint is not that checkpoint
    if (i <= sim.checkpoint || !g.grounded || past < 0 || past > T.CHECKPOINT_REACH || Math.abs(g.y - c.y) > T.CHECKPOINT_REACH) return;
    sim.checkpoint = i;
    sim.circuits = [...sim.machines.circuits];
  });

  const lost = level.strands?.some((s) => overlaps(body, s) && sim.boxes.some((b, i) => b.id === s.box && b.y > level.boxes[i].y - 0.1));
  sim.strandedFor = lost ? sim.strandedFor + T.STEP : 0;
  view.stranded = sim.strandedFor >= T.STRANDED_TIME;

  finish(sim);
  sim.happyFor = Math.max(0, sim.happyFor - T.STEP);
  const { chase } = sim.machines;
  const { siege } = sim.machines;
  const hunted = (chase !== null && Math.abs(g.x - chase.x) < T.DARK_NEAR) || (siege !== null && !siege.over && Math.abs(g.x - siege.x) < T.DARK_NEAR);
  g.mood =
    ending || sim.happyFor > 0 ? "happy" : g.pushing ? "strain" : hunted || view.light < 0.12 || g.vy < -T.MAX_FALL * 0.7 ? "scared" : "calm";
  publish(sim);
}

/**
 * A door or a lift, now at `by`, has come down on him by `dy`. In the air it takes him down with it;
 * only its edge over him, it shoves him aside; with the floor under him, that is the end of him.
 */
function comeDown(sim: Sim, by: Rect, dy: number): "clear" | "waits" | "crushed" {
  const g = sim.view.gufi;
  const obstacles = [...solidsOf(sim), ...sim.boxes];
  const down = by.y - g.y - T.GUFI.h;
  if (sweep(bodyOf(sim), "y", down, obstacles) - down < 1e-6) {
    g.y += down;
    g.vy = Math.min(g.vy, dy / T.STEP);
    sim.rising = false;
    return "clear";
  }
  return shoveAside(sim, by, obstacles) ? "waits" : "crushed";
}

/** Out from between `by` and what is on the other side of him, a little each step; false: too much of him is in there, or he cannot get out. */
function shoveAside(sim: Sim, by: Rect, obstacles: readonly Rect[]): boolean {
  const body = bodyOf(sim);
  const [left, right] = [body.x + body.w - by.x, by.x + by.w - body.x];
  const lap = Math.min(left, right);
  if (lap > T.SHOVES_UP_TO) return false;
  const dir = left < right ? -1 : 1;
  const wanted = Math.min(lap, T.SHOVE_SPEED * T.STEP) * dir;
  const moved = sweep(body, "x", wanted, obstacles);
  sim.view.gufi.x += moved;
  if (sim.view.gufi.vx * dir < 0) sim.view.gufi.vx = 0;
  return Math.abs(moved - wanted) < 1e-6;
}

/** Lifts carry whoever stands on them, Gufi and boxes alike, and whoever stands on those. True when one took him up against something. */
function ride(sim: Sim, rides: Ride[]): boolean {
  let squashed = false;
  const solids = solidsOf(sim);
  for (const { rect, dx, dy } of rides) {
    if (!dx && !dy) continue;
    const g = sim.view.gufi;
    const carried = sim.boxes.filter((b) => isOn(b, rect));
    const onIt = g.vy <= 0 && [rect, ...carried].some((r) => isOn(bodyOf(sim), r));
    for (const box of carried) {
      box.y += dy;
      box.x += sweep(box, "x", dx, [...solids, ...sim.boxes.filter((b) => b !== box)]);
    }
    if (!onIt) continue;
    const roof = dy > 0 ? solids.find((s) => overlaps({ ...bodyOf(sim), y: g.y + dy }, s) && s.y >= g.y + T.GUFI.h / 2) : undefined;
    if (roof && !shoveAside(sim, roof, [...solids, ...sim.boxes])) squashed = true;
    g.y += dy;
    g.x += sweep(bodyOf(sim), "x", dx, [...solids, ...sim.boxes]);
  }
  return squashed;
}

/** Only what is around Gufi: the way is a kilometer long, and nothing beyond this can touch him or his boxes. */
const solidsOf = (sim: Sim): Rect[] => {
  const { x } = sim.view.gufi;
  const near = (r: Rect) => r.x < x + T.AWAKE + 10 && r.x + r.w > x - T.AWAKE - 10;
  return [...sim.level.solids.filter(near), ...machineSolids(sim.level, sim.machines).filter(near)];
};

/** True when one of them came down on him. `alive`: false when he no longer holds anything up. */
function moveBoxes(sim: Sim, alive = true): boolean {
  const solids = solidsOf(sim);
  let struck = false;
  sim.boxes.forEach((box, i) => {
    if (Math.abs(box.x - sim.view.gufi.x) > T.AWAKE) return; // asleep
    const others = sim.boxes.filter((b) => b !== box);
    const was = sim.lay[i];
    const body = bodyOf(sim);
    const wind = windUnder(sim.level, sim.machines, sim.view.time, box);
    const top = wind && wind.top;
    // half out of the wind it goes in first, and only up as far as nothing holds its edge
    if (wind?.aside) box.x += sweep(box, "x", Math.sign(wind.aside) * Math.min(Math.abs(wind.aside), T.FAN_BOX_DRAW * T.STEP), [...solids, ...others, body]);
    box.vy = top === null ? Math.max(-T.MAX_FALL, box.vy - T.GRAVITY * T.STEP) : Math.min(T.FAN_BOX_RISE, box.vy + T.FAN_BOX_PUSH * T.STEP);
    const wanted = Math.min(box.vy * T.STEP, top === null ? Infinity : top - box.y);
    // coming down it rests on his head; going up it takes along whoever is on top
    const under = alive && wanted < 0 && !overlaps(body, box) ? [body] : [];
    const rides = wanted > 0 && isOn(body, box);
    const over = wanted > 0 && body.y >= box.y + box.h;
    const moved = sweep(box, "y", wanted, [...solids, ...others, ...under]);
    box.y += moved;
    if (rides) sim.view.gufi.y += sweep(body, "y", moved, [...solids, ...others]);
    // on his way down to it as it came up: it meets him, or he would fall through it
    else if (over && overlaps(body, box)) sim.view.gufi.y += sweep(body, "y", box.y + box.h - body.y, [...solids, ...others]);
    const lap = Math.min(box.x + box.w, body.x + body.w) - Math.max(box.x, body.x);
    if (under.length && moved !== wanted && -box.vy > T.CRUSH_SPEED && lap > T.CRUSH_OVER && Math.abs(box.y - body.y - body.h) < 0.01) {
      struck = true;
      return; // it goes on down, over him
    }
    if (moved !== wanted) box.vy = 0;
    if (box.y < T.FALL_LIMIT) Object.assign(box, sim.level.boxes[i], { vy: 0 });
    // not from under his feet, nor onto him or another box
    const rests = box.vy === 0 && box.x === was && !isOn(bodyOf(sim), box);
    box.astray = rests && strayed(sim.level, box, i) ? box.astray + T.STEP : 0;
    const free = ![bodyOf(sim), ...others].some((o) => overlaps(o, sim.level.boxes[i]));
    if (box.astray >= T.STRAY_TIME && free) Object.assign(box, sim.level.boxes[i], { astray: 0 });
    sim.lay[i] = box.x;
  });
  return struck;
}

/** How many boxes there are in a row from this one on, each touching the next. */
function rowOf(box: Box, dir: number, boxes: readonly Box[]): number {
  const next = boxes.find((b) => b !== box && overlaps({ ...box, x: box.x + dir * 0.02 }, b) && (b.x - box.x) * dir > 0);
  return next ? 1 + rowOf(next, dir, boxes) : 1;
}

/** Pushes a box, and through it any other it runs into: two of them together must never close the way. */
function shove(box: Box, distance: number, solids: readonly Rect[], boxes: readonly Box[]): number {
  let free = sweep(box, "x", distance, solids);
  for (const other of boxes) {
    if (other === box) continue;
    const gap = sweep(box, "x", free, [other]);
    if (gap !== free) free = gap + shove(other, free - gap, solids, boxes);
  }
  box.x += free;
  return free;
}

function moveGufi(sim: Sim, input: Input, pressed: boolean) {
  const solids = solidsOf(sim);
  const g = sim.view.gufi;
  const dir = Number(input.right) - Number(input.left);
  if (dir) g.facing = dir as 1 | -1;

  const accel = !g.grounded ? T.AIR_ACCEL : !dir ? T.GROUND_BRAKE : Math.sign(g.vx) === -dir ? T.GROUND_TURN : T.GROUND_ACCEL;
  g.vx = approach(g.vx, dir * T.RUN_SPEED, accel * T.STEP);

  sim.coyote = g.grounded ? T.COYOTE : Math.max(0, sim.coyote - T.STEP);
  sim.buffer = pressed ? T.JUMP_BUFFER : Math.max(0, sim.buffer - T.STEP);
  if (sim.buffer > 0 && sim.coyote > 0) {
    g.vy = T.JUMP_SPEED;
    sim.buffer = sim.coyote = 0;
    sim.rising = true;
    sim.risingFor = 0;
  }
  // even the quickest tap gives a real little jump
  if (sim.rising) {
    sim.risingFor += T.STEP;
    const cut = !input.jump && sim.risingFor >= T.MIN_RISE;
    if (cut && g.vy > 0) g.vy *= T.JUMP_CUT;
    if (cut || g.vy <= 0) sim.rising = false;
  }

  // sideways: a box in the way gives in slowly, unless something holds it
  const wantedX = g.vx * T.STEP;
  const wasGrounded = g.grounded;
  g.pushing = false;
  let movedX = sweep(bodyOf(sim), "x", wantedX, [...solids, ...sim.boxes]);
  g.x += movedX;
  // the wind holds him up like a floor would: he can push from it, and from the top of it, where he bobs
  const held = wasGrounded || inFan(sim.level, sim.machines, sim.view.time, { ...bodyOf(sim), y: g.y - T.FAN_BOB });
  if (movedX !== wantedX && dir && held) {
    const probe = bodyOf(sim);
    probe.x += dir * 0.01;
    const box = sim.boxes.find((b) => overlaps(probe, b));
    if (box && !solids.some((s) => overlaps(probe, s))) {
      g.load = rowOf(box, dir, sim.boxes);
      const rest = Math.min(Math.abs(wantedX - movedX), T.PUSH_SPEED * (g.load > 1 ? T.PUSH_MORE : 1) * T.STEP) * dir;
      const pushed = shove(box, rest, solids, sim.boxes);
      g.x += pushed;
      movedX += pushed;
      g.pushing = Math.abs(pushed) > 1e-6;
    }
  }
  // Bobby is in the way too: whoever jumps in lands beside him, not inside
  const { bobby } = sim.level;
  if (g.y < bobby.y + T.BOBBY_TALL && g.y > bobby.y - 1 && Math.abs(g.x - bobby.x) < T.BOBBY_BESIDE) {
    const side = g.x - movedX <= bobby.x ? -1 : 1;
    movedX += bobby.x + side * T.BOBBY_BESIDE - g.x;
    g.x = bobby.x + side * T.BOBBY_BESIDE;
  }
  if (movedX !== wantedX) g.vx = movedX / T.STEP;

  if (inFan(sim.level, sim.machines, sim.view.time, bodyOf(sim))) g.vy = Math.min(Math.max(g.vy, T.FAN_RISE), g.vy + T.FAN_PUSH * T.STEP);
  else g.vy = Math.max(-T.MAX_FALL, g.vy - (g.vy > 0 ? T.GRAVITY : T.FALL_GRAVITY) * T.STEP);
  const wantedY = g.vy * T.STEP;
  let movedY = sweep(bodyOf(sim), "y", wantedY, [...solids, ...sim.boxes]);
  if (movedY !== wantedY && breakThrough(sim, wantedY, movedY)) {
    g.vy *= wantedY > 0 ? T.CRUMBLE_BUTT : T.GLASS_KEEPS;
    movedY = sweep(bodyOf(sim), "y", g.vy * T.STEP, [...solidsOf(sim), ...sim.boxes]);
    sim.coyote = 0;
    g.y += movedY;
    g.grounded = false;
    return;
  }
  g.y += movedY;
  const blocked = movedY !== wantedY;
  if (blocked && wantedY > 0) buttShapes(sim.level, sim.machines.shapes, { ...bodyOf(sim), y: g.y + 0.02 });
  g.grounded = blocked && wantedY < 0;
  if (g.grounded && !wasGrounded) {
    g.landSpeed = -g.vy;
    g.sinceLand = 0;
    if (g.landSpeed > T.HARD_LANDING) g.vx *= T.HARD_LANDING_KEEP;
  }
  if (blocked) g.vy = 0;
}

/**
 * What stops him gives way: cards over his head, or the glass he comes down on. Not when something
 * firmer stops him too. True when the way is open.
 */
function breakThrough(sim: Sim, wanted: number, moved: number): boolean {
  const body = bodyOf(sim);
  const reached = { ...body, y: body.y + moved + (wanted > 0 ? 0.01 : -0.01) };
  const weak = wholeCrumbles(sim.level, sim.machines).filter(({ c }) => (wanted > 0 || c.brittle) && !c.thick && overlaps(reached, c));
  const firm = [...sim.level.solids, ...machineSolids(sim.level, sim.machines), ...sim.boxes].some((r) => overlaps(reached, r) && !weak.some(({ c }) => c === r));
  if (!weak.length || firm) return false;
  for (const { i } of weak) shatter(sim.machines, i, wanted > 0);
  return true;
}

function finish(sim: Sim) {
  const { gufi, bobby } = sim.view;
  const at = sim.level.bobby;
  if (sim.endingFor === null) {
    const [dx, dy] = [Math.abs(gufi.x - at.x), Math.abs(gufi.y - at.y)];
    if (dx < T.BOBBY_SEES && dy < T.CHECKPOINT_REACH) bobby.mood = "amazed";
    if (gufi.grounded && dx < T.BOBBY_REACH && dy < T.CHECKPOINT_REACH) {
      sim.endingFor = bobby.since = 0;
      bobby.joy = tokensTaken(sim) / Math.max(1, sim.level.tokens.length);
    }
    return;
  }
  const r = reunionOf(tokensTaken(sim));
  bobby.since = sim.endingFor += T.STEP;
  sim.view.ending = Math.min(1, Math.max(0, (bobby.since - r.relight) / T.RELIGHT_TIME));
  bobby.mood = bobby.since >= r.eat && bobby.since < r.eaten ? "eating" : "happy";
}

function publish(sim: Sim) {
  sim.view.boxes = sim.boxes.map(({ id, x, y }) => ({ id, x, y }));
  publishMachines(sim.level, sim.machines, sim.view, bodyOf(sim));
  sim.view.hazards = sim.level.hazards.map((h) => ({ id: h.id, active: hazardActive(h, sim.view.time) }));
}
