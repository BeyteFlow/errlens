import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

function runWithPreload(preload: string, source: string) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "errlens-"));
  try {
    const file = path.join(dir, "crash.mjs");
    fs.writeFileSync(file, source);
    const hook = pathToFileURL(path.resolve(import.meta.dirname, "../lib", preload)).href;
    const result = spawnSync(process.execPath, ["--import", hook, file], {
      encoding: "utf8",
      env: { ...process.env, NO_COLOR: "1" },
    });
    // The box wraps long paths, so drop its borders and whitespace.
    return {
      status: result.status,
      stderr: result.stderr,
      text: result.stdout.replace(/[\s│]/g, ""),
    };
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

const thrown = "function load(u) {\n  return u.name;\n}\nload(undefined);\n";
const rejected = "async function load(u) {\n  return u.name;\n}\nload(undefined);\n";

for (const [preload, kind, source] of [
  ["auto.ts", "uncaught exception", thrown],
  ["injector.ts", "uncaught exception", thrown],
  ["injector.ts", "unhandled rejection", rejected],
]) {
  test(`${preload} reports the location of an ${kind}`, () => {
    const { status, text, stderr } = runWithPreload(preload, source);

    assert.equal(status, 1);
    assert.equal(stderr, "");
    assert.match(text, /LOCATION:/);
    assert.match(text, /crash\.mjs:2:/);
  });

  test(`${preload} keeps the original ${kind} with fuzzy suggestions`, () => {
    const message = "Cannot read propeties of undefined (reading 'customerId')";
    const error = `new TypeError(${JSON.stringify(message)})`;
    const crash = source === rejected ? `Promise.reject(${error});` : `throw ${error};`;
    const { status, text, stderr } = runWithPreload(preload, crash);

    assert.equal(status, 1);
    assert.ok(stderr.includes(`TypeError: ${message}`));
    assert.match(stderr, /crash\.mjs:1:/);
    assert.match(text, /suggestions/i);
  });
}
