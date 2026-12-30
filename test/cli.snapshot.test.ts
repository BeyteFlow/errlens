import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import path from "node:path";

const cli = path.join(import.meta.dirname, "..", "bin", "index.ts");

// Review the diff after updating with:
// node --test --test-update-snapshots test/cli.snapshot.test.ts
for (const message of [
  "ReferenceError: total is not defined",
  "TypeError: Cannot read properties of undefined",
]) {
  test(`analyze: ${message}`, (t) => {
    const env: NodeJS.ProcessEnv = { ...process.env, NO_COLOR: "1", COLUMNS: "80" };
    delete env.FORCE_COLOR;
    const result = spawnSync(process.execPath, [cli, "analyze", message, "--lang", "en"], {
      encoding: "utf8",
      env,
    });

    // A recognized error exits with 1. Keep the box layout readable in the snapshot.
    assert.equal(result.status, 1, result.stderr);
    t.assert.snapshot(result.stdout.replaceAll("\r\n", "\n"), { serializers: [String] });
  });
}
