import { readFileSync, writeFileSync } from "node:fs";
import { it } from "vitest";
import { JOURNEY } from "./journey";
import { paceOf, reportOf } from "./pacing";

/** Run by `pnpm game:report`. `OUT`: where to write, without extension; `BEFORE`: the .json of an earlier run, to compare with. */
it("writes the report", () => {
  const { OUT, BEFORE } = process.env;
  const now = paceOf(JOURNEY);
  const text = reportOf(now, BEFORE ? JSON.parse(readFileSync(BEFORE, "utf8")) : undefined);
  if (!OUT) return void process.stdout.write(`\n${text}\n`);
  writeFileSync(`${OUT}.json`, JSON.stringify(now, null, 1));
  writeFileSync(`${OUT}.md`, text);
}, 60_000);
