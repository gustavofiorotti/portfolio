import { homeward } from "./9b-homeward";
import { corner } from "./10-corner";
import { depot } from "./2-depot";
import { narrow } from "./3-narrow";
import { rollers } from "./4-rollers";
import { well } from "./4b-well";
import { fuses } from "./5-fuses";
import { circuits } from "./6-circuits";
import { sign } from "./6-sign";
import { city } from "./6a-city";
import { descent } from "./6b-descent";
import { ducts } from "./7-ducts";
import { hoist } from "./7b-hoist";
import { gusts } from "./7c-gusts";
import { heave } from "./6c-heave";
import { timer } from "./3b-timer";
import { updraft } from "./5b-updraft";
import { dark } from "./8-dark";
import { quiet } from "./9-quiet";
import type { Stretch } from "./stretch";
import { underPage } from "./1-under-page";

/** Every stretch, in the order they are walked. */
export const ACTS: Stretch[] = [underPage, depot, narrow, timer, rollers, well, fuses, updraft, circuits, sign, city, heave, descent, ducts, hoist, gusts, dark, quiet, homeward, corner];
