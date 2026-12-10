// @vitest-environment node
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { findForbidden } from "./check-bundle.mjs";

describe("findForbidden", () => {
  let dir: string;
  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), "check-bundle-"));
    await mkdir(join(dir, "_next/static/chunks"), { recursive: true });
  });
  afterEach(() => rm(dir, { recursive: true, force: true }));

  it("passes a clean export", async () => {
    await writeFile(join(dir, "index.html"), "<html><script src=/a.js></script></html>");
    await writeFile(join(dir, "_next/static/chunks/a.js"), "console.log('site')");
    expect(await findForbidden(dir)).toEqual([]);
  });

  it("flags a dev tool in a nested chunk, whatever the case", async () => {
    const chunk = join(dir, "_next/static/chunks/b.js");
    await writeFile(chunk, "var Agentation=function(){};");
    expect(await findForbidden(dir)).toEqual([{ file: chunk, name: "agentation" }]);
  });

  it("ignores files that are not shipped as code or markup", async () => {
    await writeFile(join(dir, "notes.txt"), "agentation");
    expect(await findForbidden(dir)).toEqual([]);
  });
});
