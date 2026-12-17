import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const EXAMPLE_FILE = fileURLToPath(
  new URL("../../.env.example", import.meta.url),
);
const ENV_MODULE = fileURLToPath(new URL("./env.ts", import.meta.url));

describe(".env.example", () => {
  // `npm run setup` copies this file to `.env`.
  it("has values that the server accepts", () => {
    // `env.ts` ends the process on an error, so it runs in its own process.
    const { status, stderr } = spawnSync(
      process.execPath,
      [`--env-file=${EXAMPLE_FILE}`, ENV_MODULE],
      // Without this, the variables of the test run hide those of the file.
      { env: {}, encoding: "utf8" },
    );

    expect(stderr).not.toContain("Invalid environment variables");
    expect(status).toBe(0);
  });
});
