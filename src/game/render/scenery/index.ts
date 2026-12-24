import * as THREE from "three";
import type { LevelData, Section } from "../../core/types";
import { Builder } from "../builder";
import { CEILING } from "../cookie";
import { outlinesOf } from "../outlines";
import { random } from "../random";
import { CASTS } from "../shadow";
import { bobbyCorner } from "./bobby-corner";
import { cardDepot } from "./card-depot";
import { fuseRoom, type Glow } from "./fuse-room";
import { glassHall } from "./glass-hall";
import { ground } from "./ground";
import { floorOf, type Stage } from "./shared";
import { relics, type Watcher } from "./relics";
import { bobbySigns } from "./signs";
import { underPage } from "./under-page";

export type Scenery = {
  group: THREE.Group;
  /** What is left to build, a small piece each: run them all, in order. */
  pieces: (() => void)[];
  /** Only to be seen while the dark is about. */
  outlines: THREE.Group;
  glows: Glow[];
  watchers: Watcher[]; dispose(): void;
};

/** Room the first and last sections get past the level's ends, so the view never runs out of world. */
const MARGIN = 14;

/** `light`: for phones. Two sets per section, cut in stretches so only the ones in view are drawn: what is close and throws shadows, and what stands in the haze. */
export function buildScenery(level: LevelData, material: THREE.Material, outline?: THREE.Material, light = false): Scenery {
  const outlines = new THREE.Group();
  const group = new THREE.Group();
  const glows: Glow[] = [];
  const watchers: Watcher[] = [];
  const order = { next: 0 };
  const geometries: THREE.BufferGeometry[] = [];
  const wide = padded(level);
  const pieces: (() => void)[] = [];
  wide.sections.forEach((section: Section, i) => {
    const hunted = level.chases.some((c) => Math.min(c.startX, c.endX) < section.toX && Math.max(c.startX, c.endX) > section.fromX);
    const base = baseOf(level, level.sections[i]);
    const own = base ? lowered(wide, base) : wide;
    const stage: Stage = { level: own, section, near: new Builder(base, light ? "near" : "full"), far: new Builder(base, light ? "far" : "full"), rnd: random(100 + i * 13), ceiling: ceilingOf(level, level.sections[i]), floorAt: floorOf(own) };
    const up = <T extends { y: number }>(all: T[]) => all.map((o) => ({ ...o, y: o.y + base }));
    pieces.push(
      () => ground(stage),
      () => void glows.push(...up(bobbySigns(stage))),
      () => {
        if (section.theme === "under-page") underPage(stage);
        else if (section.theme === "card-depot") cardDepot(stage);
        else if (section.theme === "fuse-room") glows.push(...up(fuseRoom(stage)));
        else if (section.theme === "glass-hall") glows.push(...up(glassHall(stage)));
        else bobbyCorner(stage);
      },
      () => {
        const seen: Watcher[] = [];
        if (section.theme !== "bobby-corner") relics(stage, order, seen);
        watchers.push(...up(seen));
      },
    );
    for (const [set, casts] of [[stage.near, true], [stage.far, false]] as const) pieces.push(() => {
      if (set.empty) return;
      for (const geometry of (light ? set.buildAlong(casts ? 12 : 20, 10) : set.buildAlong(casts ? 14 : 28))) {
        const mesh = new THREE.Mesh(geometry, material);
        if (casts) mesh.layers.enable(CASTS);
        mesh.matrixAutoUpdate = false;
        geometries.push(geometry);
        group.add(mesh);
        if (!outline || !casts || !hunted) continue;
        const lines = outlinesOf(geometry, outline);
        geometries.push(lines.geometry);
        outlines.add(lines);
      }
    });
  });
  return { group, outlines, pieces, glows, watchers, dispose: () => geometries.forEach((g) => g.dispose()) };
}

/** Height of the ceiling over the floor a section starts on: its highest floor needs room too. */
export function ceilingOf(level: LevelData, section: Section): number {
  const base = baseOf(level, section);
  const tops = level.solids.filter((o) => o.x < section.toX && o.x + o.w > section.fromX && o.x + o.w / 2 > section.fromX && o.x + o.w / 2 < section.toX && o.kind !== "wall").map((o) => o.y + o.h - base);
  return Math.max(CEILING, Math.max(0, ...tops) + 12);
}

/** Height of the floor a section starts on. */
export function baseOf(level: LevelData, section: Section): number {
  const first = level.solids.find((s) => s.kind === "ground" && s.x <= section.fromX + 0.5 && s.x + s.w > section.fromX + 0.5);
  return first ? first.y + first.h : 0;
}

/** The same level seen from a floor `by` meters up. */
function lowered(level: LevelData, by: number): LevelData {
  const down = <T extends { y: number }>(all: T[]) => all.map((o) => ({ ...o, y: o.y - by }));
  return { ...level, solids: down(level.solids), extras: down(level.extras ?? []), bobby: { ...level.bobby, y: level.bobby.y - by } };
}

/** The first and last floors run on past the ends of the level: only the drawing, never the collision. */
function padded(level: LevelData): LevelData {
  const last = level.sections.length - 1;
  const sections = level.sections.map((s, i) => ({ ...s, fromX: i === 0 ? s.fromX - MARGIN : s.fromX, toX: i === last ? s.toX + MARGIN : s.toX }));
  const solids = level.solids.map((s) => {
    if (s.kind !== "ground") return s;
    const left = s.x <= 0.01 ? MARGIN : 0;
    const right = s.x + s.w >= level.width - 0.01 ? MARGIN : 0;
    return { ...s, x: s.x - left, w: s.w + left + right };
  });
  return { ...level, sections, solids };
}
