import type { Pilot } from "./pilot";

/** How each stretch is played, in its own x. Every route starts where the one before it ends. */
export const ROUTES: Record<string, (p: Pilot) => unknown> = {
  "under-page": (p) => p.run(12).jump(12.3, 14).jump(15.2, 17).jump(20.5, 24.3).jump(31.6, 35).jump(38.1, 41.7).jump(42.7, 46.3)
      .jump(48.2, 50).jump(51.2, 53).jump(54.2, 56).jump(56.8, 60.5).run(63).jump(67.6, 69.8).run(74)
      .push("box-first", 80).run(82.3).jump(82.3, 84).run(87),
  "card-depot": (p) =>
    p.push("box-step", 15.8).jump(p.x, 16.3).climb(18).run(20.6).jump(24.6, 28.3)
      .jump(29.9, 31.2).jump(31.9, 33).jump(33.4, 35).push("box-shelf", 40).run(42.1).until(() => p.y === 0).stand(42.4).jump(42.1, 40.7).run(39.2).stand(38.4).push("box-shelf", 43.8).jump(p.x, 44.4).climb(46).run(49)
      .jump(51.6, 55.2).jump(59.6, 62.6, 0.5).push("box-filler", 67).jump(p.x - 3, 60).stand(59.4)
      .push("box-crosser", 70.3).jump(p.x, 70.9).climb(73).run(76)
      .jump(78.6, 82.2).push("box-weight", 90.6).jump(p.x, 91).run(105),
  narrow: (p) =>
    p.jump(4.6, 6).jump(6.9, 8.6).jump(9.3, 11).run(12).jump(13.7, 16).jump(16.7, 19).jump(19.7, 22).jump(22.5, 25)
      .jump(29.7, 32).jump(32.9, 35).jump(35.8, 38.2).jump(39.3, 42).jump(42.5, 44.5).jump(44.9, 47).run(50)
      .stand(57.2).until(() => p.y < -2.9).jump(64.2, 66).jump(66.4, 67.6).stand(67.5).jump(67.5, 69)
      .jump(75.7, 78.2).jump(78.9, 81).jump(81.7, 84).jump(84.5, 87).run(93),
  rollers: (p) =>
    p.jump(3.4, 5).run(6.6).dodge(16.4).jump(p.x, 18.5).stand(18.8).clear(18.8, 27).dodge(31.4).jump(p.x, 33).run(39).jump(40.4, 42).dodge(65.4).jump(p.x, 67.5).jump(69.6, 73.2).run(79),
  well: (p) =>
    p.jump(13.1, 15).jump(16, 18).run(28).jump(29.1, 31).run(45).until(() => p.y < -3.9, () => (p.x < 47.6 ? { right: true } : {}))
      .wind("fan-well").until(() => p.y > 6.8).drift(44)
      .jump(38.7, 34.6).jump(29.7, 27).jump(26.3, 23.8).jump(23.2, 20.6)
      .stand(20.6).jump(20.4, 18.8).push("box-left", 12.02).jump(p.x, 12.8).climb(10.6)
      .jump(5.9, 3.9).stand(3.8).until(() => p.y > 16.99).run(6).jump(13.6, 17.4).jump(24.6, 28.6).run(71),
  "fuse-room": (p) =>
    p.jump(4.95, 7.8).jump(9.95, 12.8).jump(13.95, 16.8).stand(20).gate("curtain-1").run(23.5).jump(26.95, 29.6).stand(30).gate("curtain-2").run(33).stand(33.8).gate("curtain-3").run(37)
      .push("box-stone", 43.1).gate("curtain-box").push("box-stone", 49).run(47).jump(50.1, 53.2).run(56).jump(57.6, 61.2)
      .push("box-companion", 78.8).jump(p.x, 79.4).climb(81.5).run(91),
  circuits: (p) =>
    p.stand(6.2).bump().run(18).stand(21.2).bump().jump(23.6, 27).jump(27.7, 30.2).stand(31.4).bump().jump(32.7, 35.4).jump(36.3, 39.6).run(46)
      .jump(47.7, 50.9).jump(51.5, 55.2).jump(56.1, 59.4).jump(63.7, 67.2)
      .stand(69.7).bump().until(() => p.at("box-circuit").y < 0.01).bump().push("box-circuit", 82.8).jump(p.x, 83.4).climb(85.5).run(90)
      .stand(96).jump(96.4, 98.6).jump(99.3, 102).stand(102.8).jump(101.3, 98.8).jump(99.3, 102).climb(105).run(113).stand(119).wait(2.4).run(127),
  sign: (p) =>
    p.jump(9.8, 12).jump(16.4, 18.2).jump(19.2, 20.6).run(22).push("box-zero", 11.22).run(14).jump(16.4, 18.2).run(22).jump(22.9, 24.2).run(32),
  city: (p) =>
    p.jump(7.4, 11).jump(12, 15.4).jump(16.5, 19.8).jump(20.5, 24).jump(24.3, 28).run(29).run(33).stand(34.4)
      .lift("lift-city").run(35.7).stand(36).until(() => p.y > 5.99).run(39).jump(39.8, 43).jump(43.4, 46.3).jump(46.6, 50).run(52).run(53.5).run(62),
  descent: (p) =>
    p.jump(8.95, 11.8).stand(16.8).gate("curtain-descent").run(20).jump(27.95, 30.8).run(37).stand(40)
      .jump(28.4, 25.3).jump(24.8, 21.7).jump(4.7, 2.9).stand(2.7).wind("fan-descent").until(() => p.y > -2).drift(7).jump(12.7, 14.6).run(15.8).stand(16).push("box-descent", 4.8).run(5).stand(3.1)
      .push("box-descent", 26).jump(p.x, 26.6).run(32).jump(32.95, 35.8).run(59),
  ducts: (p) =>
    p.run(9.6).until(() => p.y > 3.8).drift(12).run(17).run(21).run(25).wind("fan-hole-2").drift(36).stand(43)
      .lift("lift-past").run(45).stand(45.3).until(() => p.y > 3.6).jump(45.9, 48.8).run(58)
      .push("box-lift", 66.4).jump(p.x, 67).jump(70, 73).until(() => p.y > 4.19).run(77).run(83.5)
      .jump(87.4, 91.4).stand(96).lift("lift-across").run(99).stand(99.4)
      .until(() => p.at("lift-across").x > 103.95).run(106).leap(115).run(121),
  hoist: (p) =>
    p.push("box-hoist", 12.4).lift("lift-hoist").push("box-hoist", 16.7).until(() => p.at("lift-hoist").y > 4.69).push("box-hoist", 23.9)
      .climb(24.6).stand(25).bump().stand(22.8).push("box-hoist", 44.03).run(44.5).until(() => p.y < 1.3).stand(43).wind("fan-hoist").until(() => !p.blows("fan-hoist"))
      .push("box-hoist", 55.78).climb(56.4).climb(58).run(77),
  timer: (p) => p.run(16.8).run(21),
  updraft: (p) => p.run(9).jump(9.8, 13).run(16).until(() => p.y > 4.6).drift(18).run(26.4).until(() => p.sim.view.gufi.grounded).run(33),
  heave: (p) =>
    p.jump(3.7, 5.2).jump(5.5, 6.9).stand(7.2).jump(7.4, 8.8, 0.05).push("box-gust", 16.38)
      .run(10.9).jump(10.7, 9.4).jump(8.7, 7).stand(6.9).jump(7.2, 10).run(12.2).until(() => p.at("box-gust").y > 3.19, () => (p.x < 15.2 ? { right: true } : {}))
      .push("box-gust", 24.78).climb(25.6).climb(27).run(32.4).until(() => p.y === 0).run(39),
  gusts: (p) => p.run(11).jump(11.2, 14.6).run(20).run(26.4).until(() => p.y > 3.9).drift(29).run(39),
  dark: (p) =>
    p.jump(15.6, 19.2).jump(21.4, 23).jump(27.6, 30.2).jump(30.7, 32.2).jump(32.5, 34.6).jump(35.95, 38.8).jump(40.6, 44.2).run(54)
      .run(60).jump(65.2, 67).jump(68.2, 70).jump(71.6, 75.4).run(78).jump(78.95, 81.8).run(85).drift(95).run(103)
      .jump(116.2, 119).jump(119.5, 122).jump(122.4, 125).jump(125.4, 128).jump(128.7, 132).run(145),
  quiet: (p) =>
    p.stand(27.2).bump().push("box-last", 51.78).jump(p.x, 52.2).leap(54).run(69),
  homeward: (p) => p.run(45),
  "bobby-corner": (p) => p.run(10.2),
};

/** The hidden ways: from which checkpoint, the token there, and how he is back on the way afterwards. */
export const SECRETS: Record<string, { from: string; play: (p: Pilot) => unknown }> = {
  "t-other-way": { from: "start", play: (p) => p.jump(4.7, 3.2).run(-8).jump(-9.2, -12.8).jump(-14, -15.4).jump(-16, -17.8).run(-18).run(-15).jump(-12.3, -9).jump(1.5, 3).run(8) },
  "t-over-pile": { from: "pile", play: (p) => p.jump(48.2, 50).jump(51.2, 53).jump(54.2, 56).jump(55.4, 53).stand(52.3).lift("lift-pile").jump(52, 49.4).stand(49).until(() => p.y > 10.39).jump(48.3, 45).jump(43.9, 40.2).jump(38.7, 35).run(33).run(30.5).until(() => p.y === 0).jump(31.6, 35).run(37) },
  "t-box-back": { from: "depot", play: (p) => p.jump(9.2, 10.6).run(12).push("box-step", 5.6).jump(p.x, 6.2).jump(6, 4.4).stand(4).lift("lift-box-back").stand(2.3).until(() => p.y > 11.39).jump(1.6, -2).run(-2.9).run(2.3).until(() => p.sim.view.gufi.grounded).stand(0.6).push("box-step", 8) },
  "t-over-way": { from: "depot", play: (p) => p.push("box-step", 15.8).jump(p.x, 16.3).climb(18).jump(19.6, 22.4).run(22.9).until(() => p.y > 11.8, () => ({ jump: true, right: p.x < 26.6 })).drift(22.8).jump(21.2, 17.8).jump(17.3, 14).run(11.6).until(() => p.y === 0).run(15.3).jump(p.x, 16.3).climb(18) },
  "t-page": { from: "cards-up", play: (p) => p.jump(29.7, 32).jump(32.9, 35).jump(35.8, 38.2).jump(39.3, 42).jump(42.5, 44.5).jump(44.9, 47).jump(48.4, 51.3).jump(52, 54.5).jump(55.2, 57.7).jump(58.4, 60.9).jump(61.6, 64.1).jump(64.8, 67.3).jump(68, 70.5).run(72.2).run(73.4).until(() => p.y === 0) },
  "t-hollow": { from: "companion", play: (p) => p.push("box-companion", 68.4).jump(p.x, 69).stand(79.2).wind("fan-hollow").until(() => !p.blows("fan-hollow")).stand(81).until(() => p.y < -10.9).jump(76.9, 74).stand(71.6).gate("curtain-under").run(63.9).stand(68.6).gate("curtain-under").jump(74, 76.9).stand(81).until(() => p.y > -0.2).drift(79.2).run(72) },
  "t-wrong-half": { from: "halves", play: (p) => p.stand(21.2).bump().jump(23.6, 27).jump(27.7, 30.2).stand(31.9).jump(32.6, 34.5).jump(34.8, 37.2).stand(37.2).run(40).stand(40.4).wind("fan-lid").until(() => !p.blows("fan-lid")).stand(43.3).until(() => p.y < -10.9).jump(48.9, 51.8).run(57.4).run(53).jump(52, 49).stand(43.3).until(() => p.y > -0.01).drift(45.5) },
  "t-climb": { from: "climb", play: (p) => p.stand(96).jump(96.4, 98.6).jump(99.3, 102).stand(102.8).jump(101.3, 98.8).jump(97.7, 94.8).stand(94.2).lift("lift-climb").stand(92.2).until(() => p.y > 15.79).jump(91.2, 87.4).run(85.4).run(90).until(() => p.y === 0) },
  "t-past-stop": { from: "lift", play: (p) => p.stand(43).lift("lift-past").run(45).stand(45.3).until(() => p.y > 7.3).run(45.9).until(() => p.y > 16.6, () => ({ jump: true, right: p.x < 49.8 })).drift(45.8).run(43).run(42).until(() => p.y === 0) },
  "t-breath": { from: "lift-sent", play: (p) => p.push("box-lift", 66.4).jump(p.x, 67).jump(70, 73).until(() => p.y > 4.19).run(77).stand(85.4).wind("fan-breath").until(() => !p.blows("fan-breath")).stand(89.3).until(() => p.y < -10.9).jump(83.9, 81).stand(78.4).gate("curtain-breath").run(72.2).stand(74.6).gate("curtain-breath").jump(80.9, 83.8).stand(89.3).until(() => p.y > 0.6).drift(91.4) },
  "t-higher": { from: "quiet", play: (p) => p.stand(27.2).bump().push("box-last", 51.78).jump(p.x, 52.2).leap(47.4).jump(46.6, 43.4).jump(42.6, 39.6).jump(38.8, 35.8).jump(35, 32).jump(31.2, 28).run(25).run(23).until(() => p.y === 0) },
  "t-well": { from: "well", play: (p) => p.run(45).until(() => p.y < -3.9, () => (p.x < 47.6 ? { right: true } : {})).run(68.4).run(48).wind("fan-well").until(() => p.y > 6.8).drift(44) },
};
