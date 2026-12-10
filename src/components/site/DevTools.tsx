"use client";
import dynamic from "next/dynamic";

// The Agentation toolbar (visual feedback for the agent) is a dev-only tool. NODE_ENV is inlined at
// build time, so in production this branch, and the dynamic import with it, is dropped from the
// bundle; a static import would ship the whole package to every visitor even if never rendered.
// scripts/check-bundle.mjs fails the build if it ever reaches out/ again.
const Agentation =
  process.env.NODE_ENV === "development"
    ? dynamic(() => import("agentation").then((m) => m.Agentation), { ssr: false })
    : null;

/** Local development helpers; renders nothing in production. */
export function DevTools() {
  return Agentation ? <Agentation endpoint="http://localhost:4747" /> : null;
}
