import { corner } from "./9-corner";
import { depot } from "./2-depot";
import { narrow } from "./3-narrow";
import type { Stretch } from "./stretch";
import { underPage } from "./1-under-page";

/** Every stretch, in the order they are walked. */
export const ACTS: Stretch[] = [underPage, depot, narrow, corner];
