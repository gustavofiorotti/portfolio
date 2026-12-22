"use client";
import { Component, type ReactNode } from "react";

// What decides when, and whether, the 3D Bobby comes in (MascotStage).

/** If the 3D scene throws (no WebGL, lost context), fall back to the plain switch. */
export class SceneBoundary extends Component<{ onError: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/** The visitor asked the browser to save data: no 3D (the plain switch does the job). */
export function savesData(): boolean {
  return Boolean((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData);
}

/** Waits until the opening is over (html[data-intro] gone), so the 3D never janks it. */
export function afterIntro(run: () => void): () => void {
  const html = document.documentElement;
  if (!html.dataset.intro) {
    run();
    return () => {};
  }
  const mo = new MutationObserver(() => {
    if (!html.dataset.intro) {
      mo.disconnect();
      run();
    }
  });
  mo.observe(html, { attributes: true, attributeFilter: ["data-intro"] });
  return () => mo.disconnect();
}
