import * as THREE from "three";
import type { LevelData, Section } from "../../core/types";
import { Builder } from "../builder";
import { random } from "../random";
import { CASTS } from "../shadow";
import { bobbyCorner } from "./bobby-corner";
import { cardDepot } from "./card-depot";
import { fuseRoom, type Glow } from "./fuse-room";
import { ground } from "./ground";
import { floorOf, type Stage } from "./shared";
import { relics, type Watcher } from "./relics";
import { bobbySigns } from "./signs";
import { underPage } from "./under-page";

export type Scenery = {
  group: THREE.Group;
  /** What is left to build, a small piece each: run them all, in order. */
  pieces: (() => void)[];
  glows: Glow[];
  watchers: Watcher[]; dispose(): void;
};

/** Room the first and last sections get past the level's ends, so the view never runs out of world. */
const MARGIN = 14;

/** Two sets per section, cut in stretches so only the ones in view are drawn: what is close and throws shadows, and what stands in the haze. */
export function buildScenery(level: LevelData, material: THREE.Material): Scenery {
  const group = new THREE.Group();
  const glows: Glow[] = [];
  const watchers: Watcher[] = [];
  const order = { next: 0 };
  const geometries: THREE.BufferGeometry[] = [];
  const wide = padded(level);
  const pieces: (() => void)[] = [];
  wide.sections.forEach((section: Section, i) => {
    const stage: Stage = { level: wide, section, near: new Builder(), far: new Builder(), rnd: random(100 + i * 13), floorAt: floorOf(wide) };
    pieces.push(
      () => ground(stage),
      () => void glows.push(...bobbySigns(stage)),
      () => {
        if (section.theme === "under-page") underPage(stage);
        else if (section.theme === "card-depot") cardDepot(stage);
        else if (section.theme === "fuse-room") glows.push(...fuseRoom(stage));
        else bobbyCorner(stage);
      },
      () => {
        if (section.theme !== "bobby-corner") relics(stage, order, watchers);
      },
    );
    for (const [set, casts] of [[stage.near, true], [stage.far, false]] as const) pieces.push(() => {
      if (set.empty) return;
      for (const geometry of set.buildAlong(casts ? 14 : 28)) {
        const mesh = new THREE.Mesh(geometry, material);
        if (casts) mesh.layers.enable(CASTS);
        mesh.matrixAutoUpdate = false;
        geometries.push(geometry);
        group.add(mesh);
      }
    });
  });
  return { group, pieces, glows, watchers, dispose: () => geometries.forEach((g) => g.dispose()) };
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
