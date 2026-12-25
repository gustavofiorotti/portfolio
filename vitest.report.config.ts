import base from "./vitest.config";

/** `pnpm game:report`: not a test, but it plays the game the same way the tests do. */
const config = { ...base, test: { environment: "node" as const, include: ["src/game/levels/pacing.report.ts"] } };
export default config;
