"use client";
import { MascotStage } from "@/components/mascot/MascotStage";
import { useGameOpen } from "./game-open";

/** Bobby's 3D leaves while the game covers the page: two scenes at once would halve the frame rate. */
export function HomeMascot() {
  return useGameOpen() ? null : <MascotStage />;
}
