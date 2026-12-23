import { corner } from "./9-corner";
import { depot } from "./2-depot";
import { narrow } from "./3-narrow";
import { rollers } from "./4-rollers";
import { fuses } from "./5-fuses";
import { circuits } from "./6-circuits";
import type { Stretch } from "./stretch";
import { underPage } from "./1-under-page";

/** Every stretch, in the order they are walked. */
export const ACTS: Stretch[] = [underPage, depot, narrow, rollers, fuses, circuits, corner];
