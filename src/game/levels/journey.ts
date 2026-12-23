import type { LevelData } from "../core/types";
import { underPage } from "./journey/1-under-page";
import { depot } from "./journey/2-depot";
import { corner } from "./journey/8-corner";
import { join } from "./journey/stretch";

/** The whole way, from under the page to Bobby, with no screen between one stretch and the next. */
export const JOURNEY: LevelData = join([underPage, depot, corner], {
  start: { x: 8, y: 0 },
  bobby: { x: 11.5, y: 0 },
});
