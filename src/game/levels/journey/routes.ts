import type { Pilot } from "./pilot";

/** How each stretch is played, in its own x. Every route starts where the one before it ends. */
export const ROUTES: Record<string, (p: Pilot) => unknown> = {
  "under-page": (p) => p.run(12).jump(12.3, 14).jump(15.2, 17).jump(20.5, 24.3).jump(31.6, 35).jump(38.1, 41.7).jump(42.7, 46.3).run(51),
  "card-depot": (p) =>
    p.push("box-step", 15.8).jump(p.x, 16.3).climb(18).run(20.6).jump(24.6, 28.3)
      .push("box-weight", 36.6).jump(p.x, 37).run(41).run(46).run(53),
};

/** The hidden ways: from which checkpoint, the token there, and how he is back on the way afterwards. */
export const SECRETS: Record<string, { from: string; play: (p: Pilot) => unknown }> = {
  "t-other-way": { from: "start", play: (p) => p.jump(4.7, 3.2).jump(2.6, 0).stand(-0.6).run(8) },
  "t-under-floor": { from: "start", play: (p) => p.run(12).jump(12.3, 14).jump(15.2, 17).stand(20).run(27).stand(24.6).run(22.2).stand(22).jump(22.2, 24.2).run(30) },
  "t-box-back": { from: "depot", play: (p) => p.jump(9.2, 10.6).run(12).push("box-step", 5.6).jump(p.x, 6.2).jump(6, 4.4).run(3.6).stand(3.6).run(2).push("box-step", 8) },
  "t-over-way": { from: "depot", play: (p) => p.push("box-step", 15.8).jump(p.x, 16.3).climb(18).jump(19.6, 22.4).jump(23, 26.4).run(27.6).run(30) },
};
