"use client";
import { useEffect } from "react";
import { armSound } from "@/lib/sound";

/** Lets the site's sounds start on the visitor's first gesture, for who comes back with them on. */
export function SoundGate() {
  useEffect(() => armSound(), []);
  return null;
}
