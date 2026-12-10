let cached: boolean | undefined;

/**
 * Whether the browser can draw WebGL, probed once per page. The probe context is released right
 * away: it would otherwise count toward the browser's limit of live contexts until garbage
 * collection, and the stage asks on every resize across 1024 px.
 */
export function hasWebGL(): boolean {
  if (cached !== undefined) return cached;
  try {
    const c = document.createElement("canvas");
    const gl = c.getContext("webgl2") || c.getContext("webgl");
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    cached = Boolean(gl);
  } catch {
    cached = false;
  }
  return cached;
}

/** Forgets the cached answer (tests only). */
export function resetWebGLProbe(): void {
  cached = undefined;
}
