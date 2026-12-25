import type { LevelData } from "../core/types";
import { ACTS } from "./journey/acts";
import { tell } from "./journey/story";
import { originsOf, join } from "./journey/stretch";

/** The whole way, from under the page to Bobby, with no screen between one stretch and the next. */
export const JOURNEY: LevelData = tell(join(ACTS, { start: { x: 8, y: 0 }, bobby: { x: 11.5, y: 0 } }), originsOf(ACTS));
