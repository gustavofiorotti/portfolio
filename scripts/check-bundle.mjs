// Runs after `next build` (postbuild): fails if a dev-only tool ended up in the static export.
// A plain import of a "use client" module is bundled even when it only renders in development,
// so this checks the shipped files instead of trusting the source.
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

export const OUT_DIR = fileURLToPath(new URL("../out", import.meta.url));

/** Packages that must never reach visitors, matched case-insensitively in the shipped files. */
export const FORBIDDEN = ["agentation"];

const SHIPPED = /\.(?:js|mjs|css|html)$/;

/** Files under dir (recursively) whose text contains a forbidden name, as { file, name } pairs. */
export async function findForbidden(dir, names = FORBIDDEN) {
  const hits = [];
  const entries = await readdir(dir, { recursive: true, withFileTypes: true });
  for (const entry of entries) {
    if (!entry.isFile() || !SHIPPED.test(entry.name)) continue;
    const file = join(entry.parentPath, entry.name);
    const text = (await readFile(file, "utf8")).toLowerCase();
    for (const name of names) if (text.includes(name.toLowerCase())) hits.push({ file, name });
  }
  return hits;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const hits = await findForbidden(OUT_DIR);
  for (const { file, name } of hits) console.error(`[check-bundle] "${name}" found in ${file}`);
  if (hits.length) process.exitCode = 1;
  else console.log("[check-bundle] no dev-only packages in out/");
}
