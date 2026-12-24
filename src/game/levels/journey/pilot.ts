import { createSim, NO_INPUT, respawn, step, type Input, type Sim } from "../../core/sim";
import { STEP } from "../../core/tuning";
import type { LevelData } from "../../core/types";

/**
 * Plays the level for the tests, through the real simulation, from orders a person would give:
 * run there, jump here, push that. Any order that cannot be met throws, saying where.
 */
export class Pilot {
  readonly sim: Sim;
  /** Added to every x: orders are written from the left edge of a stretch, like the levels. */
  origin = 0;
  /** The same for y: the height the stretch starts at. */
  base = 0;
  jumps = 0;
  /** Presses jump number `at` this many seconds early (< 0) or late (> 0): measures how forgiving it is. */
  slip: { at: number; seconds: number } | null = null;

  /** Called after every step, to measure while the orders run. */
  watch: (() => void) | null = null;

  constructor(readonly level: LevelData, checkpoint = 0) {
    this.sim = createSim(level);
    if (checkpoint > 0) {
      this.sim.checkpoint = checkpoint;
      respawn(this.sim);
      this.sim.view.respawns = 0;
    }
  }

  get x() { return this.sim.view.gufi.x - this.origin; }
  get y() { return this.sim.view.gufi.y - this.base; }
  get time() { return this.sim.view.time; }

  fail(what: string): never {
    const { dead } = this.sim.view.gufi;
    throw new Error(`${what}${dead ? " (dead)" : ""} at x=${this.x.toFixed(2)} y=${this.y.toFixed(2)} (level x=${(this.x + this.origin).toFixed(1)}), jump #${this.jumps}`);
  }

  tick(input: Partial<Input>) {
    step(this.sim, { ...NO_INPUT, ...input });
    if (this.sim.view.gufi.dead) this.fail("died");
    this.watch?.();
  }

  /** Repeats an input until something is true. */
  until(done: () => boolean, input: Partial<Input> | (() => Partial<Input>) = {}, what = "never happened", limit = 12) {
    for (let t = 0; !done(); t += STEP) {
      if (t > limit) this.fail(what);
      this.tick(typeof input === "function" ? input() : input);
    }
    return this;
  }

  private towards = (x: number): Partial<Input> => (x > this.x ? { right: true } : { left: true });

  /** Runs past `x`, without slowing down. */
  run(x: number) {
    const right = x > this.x;
    return this.until(() => (right ? this.x >= x : this.x <= x), this.towards(x), `could not run to ${x}`);
  }

  wait(seconds: number) {
    const from = this.time;
    return this.until(() => this.time >= from + seconds - 1e-6);
  }

  /** Stops standing still close to `x`. */
  stand(x: number) {
    for (let i = 0; i < 900; i++) {
      const g = this.sim.view.gufi;
      const off = x - this.x;
      const slide = (g.vx * Math.abs(g.vx)) / 40;
      if (Math.abs(off) < 0.12 && Math.abs(g.vx) < 0.3 && g.grounded) return this.until(() => Math.abs(this.sim.view.gufi.vx) < 1e-6);
      this.tick(Math.abs(off - slide) < 0.06 ? {} : off > slide ? { right: true } : { left: true });
    }
    return this.fail(`could not stand at ${x}`);
  }

  /** Pushes whatever is in the way until a box is at `x` (its left edge) or beyond. */
  push(id: string, x: number) {
    const box = () => {
      const b = this.sim.boxes.find((o) => o.id === id);
      return (b ?? this.fail(`no box ${id}`)).x - this.origin;
    };
    const right = x > box();
    return this.until(() => (right ? box() >= x - 0.02 : box() <= x + 0.02), right ? { right: true } : { left: true }, `could not push ${id} to ${x}`, 20);
  }

  /**
   * Runs to `from` and jumps, holding the direction of `to` until he lands. Lets go of the
   * direction in the air once over `to`, so he comes down there. `hold`: seconds on the button.
   */
  jump(from: number, to: number, hold = 0.5) {
    const slip = this.slip?.at === this.jumps ? this.slip.seconds : 0;
    const right = to > from;
    const past = () => (right ? this.x >= from : this.x <= from);
    const dir = right ? { right: true } : { left: true };
    if (!past()) this.run(from);
    // a slip is a moment, not a place: earlier or later by that long at the speed he is going
    if (slip > 0) for (let t = 0; t < slip - 1e-6; t += STEP) this.tick(dir);
    this.jumps += 1;
    // still down from the jump before: let go first, or this is no new press
    if (this.sim.jumpHeld) this.tick(dir);
    this.tick({ ...dir, jump: true });
    for (let t = 0; !this.sim.view.gufi.grounded || t < 0.1; t += STEP) {
      if (t > 3) this.fail("never landed");
      const over = right ? this.x >= to : this.x <= to;
      this.tick({ ...(over ? {} : dir), jump: t < hold });
    }
    return this;
  }

  /** From a standstill against something: straight up, then onto it. */
  climb(to: number) {
    return this.jump(this.x, to);
  }

  /** Waits for sparks to go out, from the moment they do: the whole pause is his. */
  gate(id: string) {
    const i = this.level.hazards.findIndex((h) => h.id === id);
    const on = () => this.sim.view.hazards[i].active;
    return this.until(on).until(() => !on());
  }

  /** Jumps straight up, to touch what is over his head. */
  bump() {
    if (this.sim.jumpHeld) this.tick({});
    this.tick({ jump: true });
    for (let t = 0; !this.sim.view.gufi.grounded || t < 0.1; t += STEP) this.tick({ jump: t < 0.4 });
    return this;
  }

  /** Lets the wind carry him, leaning towards `x`, until he stands beyond it. */
  drift(x: number) {
    const right = x > this.x;
    return this.until(() => (right ? this.x >= x : this.x <= x) && this.sim.view.gufi.grounded, right ? { right: true } : { left: true }, `the wind did not take him to ${x}`);
  }

  /** Jumps into the wind and lets it carry him towards `x`. */
  leap(x: number) {
    if (this.sim.jumpHeld) this.tick({});
    for (let t = 0; t < 0.35; t += STEP) this.tick({ jump: true });
    return this.drift(x);
  }

  /** Waits for a lift to come back to where it starts, so he has all its rest to step on. */
  lift(id: string) {
    const i = this.level.lifts.findIndex((l) => l.id === id);
    const home = () => {
      const at = this.sim.view.lifts[i];
      return Math.hypot(at.x - this.level.lifts[i].x, at.y - this.level.lifts[i].y) < 0.01;
    };
    return this.until(() => !home()).until(home, {}, "the lift never came back", 20);
  }

  /** Waits for the wind to start. */
  wind(id: string) {
    const i = this.level.fans.findIndex((f) => f.id === id);
    return this.until(() => !this.sim.view.fans[i].active).until(() => this.sim.view.fans[i].active);
  }

  /** Waits for a tube to light: all the time it holds is his. */
  glow(id: string) {
    const i = this.level.tubes!.findIndex((t) => t.id === id);
    return this.until(() => !this.sim.view.tubes[i].on).until(() => this.sim.view.tubes[i].on);
  }

  blows(id: string) {
    return this.sim.view.fans[this.level.fans.findIndex((f) => f.id === id)].active;
  }

  /** Where a box or a lift is now, measured like the orders. */
  at(id: string) {
    const o = [...this.sim.boxes, ...this.sim.view.lifts].find((i) => i.id === id) ?? this.fail(`no ${id}`);
    return { x: o.x - this.origin, y: o.y - this.base };
  }

  /** Waits until no roller is between two places. */
  clear(from: number, to: number) {
    return this.until(() => this.sim.view.rollers.every((r) => !r.active || r.x - this.origin < from || r.x - this.origin > to));
  }

  /** Runs to `x` jumping every roller he meets, and standing still for the ones that catch up with him. */
  dodge(x: number) {
    const right = x > this.x;
    const dir = right ? { right: true } : { left: true };
    let held = 0;
    let late = -1;
    return this.until(() => (right ? this.x >= x : this.x <= x) && this.sim.view.gufi.grounded, () => {
      const g = this.sim.view.gufi;
      let behind = false;
      let due = false;
      this.level.rollers.forEach((r, i) => {
        const at = this.sim.view.rollers[i];
        if (!at.active || Math.abs(g.y - r.y) > 1.8) return;
        const way = at.x - g.x;
        const speed = Math.sign(r.toX - r.fromX) * r.speed;
        if (way * speed >= 0) return; // going away
        if (Math.abs(way) < 5 && Math.sign(way) !== (right ? 1 : -1)) behind = true;
        if (!g.grounded) return;
        const meet = way / (g.vx - speed);
        if (meet > 0 && meet < 0.3) due = true;
      });
      if (due && held <= 0 && late < 0 && g.grounded) late = this.slip?.at === this.jumps ? Math.round(this.slip.seconds / STEP) : 0;
      if (late >= 0 && late-- === 0) {
        held = 30;
        this.jumps += 1;
      }
      held -= 1;
      return { ...(behind ? {} : dir), jump: held > 0 };
    }, `could not dodge to ${x}`, 40);
  }

  has(token: string) {
    return this.sim.view.tokens.some((t) => t.id === token && t.taken) || this.fail(`token ${token} not taken`);
  }
}
