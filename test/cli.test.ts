import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import pkg from "../package.json" with { type: "json" };

const repoRoot = path.join(import.meta.dirname, "..");
const cli = path.join(repoRoot, "bin", "index.ts");
const ANSI_RE = new RegExp("\\u001b\\[[0-9;]*m");

function runCli(args: string[]) {
  return spawnSync(process.execPath, [cli, ...args], {
    cwd: repoRoot,
    encoding: "utf8",
    env: { ...process.env, NO_COLOR: "1" },
  });
}

test("--version prints the package version", () => {
  const result = runCli(["--version"]);
  assert.equal(result.status, 0);
  assert.equal(result.stdout.trim(), pkg.version);
});

test("--help lists the run and analyze commands", () => {
  const result = runCli(["--help"]);
  assert.equal(result.status, 0);
  assert.match(result.stdout, /\brun\b/);
  assert.match(result.stdout, /\banalyze\b/);
});

test("analyze --json outputs machine-readable JSON without ANSI codes", () => {
  const result = runCli([
    "analyze",
    "TypeError: Cannot read properties of undefined",
    "--json",
  ]);
  assert.equal(result.status, 1);
  assert.equal(ANSI_RE.test(result.stdout), false);

  const payload = JSON.parse(result.stdout);
  assert.equal(payload.code, 1);
  assert.ok(payload.count >= 1);
  assert.equal(
    payload.matches[0].name,
    "TypeError: Cannot read properties of undefined"
  );
  assert.equal("matchedText" in payload.matches[0], false);
  assert.deepEqual(payload.locations, []);
});

test("analyze --json with an unknown language falls back to English", () => {
  const english = JSON.parse(
    runCli(["analyze", "is not a function", "--json"]).stdout
  );
  const fallback = JSON.parse(
    runCli(["analyze", "is not a function", "--lang", "xx", "--json"]).stdout
  );
  assert.equal(fallback.count, english.count);
  assert.equal(
    fallback.matches[0].explanation,
    english.matches[0].explanation
  );
});

test("analyze exits 0 when nothing matches", () => {
  const result = runCli(["analyze", "totally unknown failure xyz", "--json"]);
  assert.equal(result.status, 0);
  const payload = JSON.parse(result.stdout);
  assert.equal(payload.code, 0);
  assert.equal(payload.count, 0);
  assert.deepEqual(payload.matches, []);
});

test("analyze renders a themed report", () => {
  const result = runCli([
    "analyze",
    "Cannot read properties of undefined",
    "--theme",
    "monokai",
    "--verbose",
  ]);
  assert.equal(result.status, 1);
  assert.match(result.stdout, /ErrLens Analysis/);
  assert.match(result.stdout, /WHAT:/);
  assert.match(result.stdout, /FIXES:/);
  assert.match(result.stdout, /MATCH:/);
});

test("analyze rejects an unknown theme", () => {
  const result = runCli(["analyze", "is not a function", "--theme", "nope"]);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /Unknown theme "nope"/);
});

test("run analyzes a crashing script and preserves the exit code", () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "errlens-cli-"));
  try {
    const crashFile = path.join(tmpDir, "crash.js");
    fs.writeFileSync(
      crashFile,
      "const user = undefined;\nconsole.log(user.name);\n",
      "utf8"
    );

    const json = runCli(["run", crashFile, "--json"]);
    assert.equal(json.status, 1);
    const payload = JSON.parse(json.stdout);
    assert.equal(payload.code, 1);
    assert.ok(payload.count >= 1);
    assert.equal(
      payload.matches[0].name,
      "TypeError: Cannot read properties of undefined"
    );
    assert.ok(payload.locations.length >= 1);
    assert.ok(payload.locations[0].file.endsWith("crash.js"));
    assert.equal(payload.locations[0].line, 2);

    const pretty = runCli(["run", crashFile]);
    assert.equal(pretty.status, 1);
    assert.match(pretty.stdout, /ErrLens Analysis/);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

for (const folder of ["project (backup", "project backup)"]) {
  test(`run retains real crashing frames and context from ${folder}`, () => {
    const tmpDir = fs.mkdtempSync(path.join(repoRoot, ".errlens-paren-"));
    try {
      const crashFolder = path.join(tmpDir, folder);
      fs.mkdirSync(crashFolder);
      const crashFile = path.join(crashFolder, "crash.cjs");
      fs.writeFileSync(
        crashFile,
        "function crash() {\n  const user = undefined;\n  return user.name;\n}\ncrash();\n",
        "utf8"
      );

      const json = runCli(["run", crashFile, "--json"]);
      assert.equal(json.status, 1);
      const payload = JSON.parse(json.stdout);
      assert.deepEqual(payload.locations[0], {
        function: "crash",
        file: crashFile,
        line: 3,
        column: 15,
      });

      const pretty = runCli(["run", crashFile, "--context"]);
      assert.equal(pretty.status, 1);
      assert.match(pretty.stdout, /CONTEXT:/);
      assert.match(pretty.stdout, /return user\.name;/);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
}

test("run retains raw ambiguous frames rather than showing a guessed source location", () => {
  const tmpDir = fs.mkdtempSync(path.join(repoRoot, ".errlens-ambiguous-"));
  try {
    const cases = [
      {
        folder: path.join("project backup) (", "archive)"),
        method: "crash",
        source: "function crash() {\n  const user = undefined;\n  return user.name;\n}\ncrash();\n",
      },
      {
        folder: "project backup)",
        method: "foo (/bar)",
        source: 'const obj = { ["foo (/bar)"]() {\n  const user = undefined;\n  return user.name;\n} };\nobj["foo (/bar)"]();\n',
      },
    ];
    // POSIX paths can have the exact ") (/" shape in the review. For
    // portability, the two cases below use the native path separators.
    for (const { folder, method, source } of cases) {
      const crashFolder = path.join(tmpDir, folder);
      fs.mkdirSync(crashFolder, { recursive: true });
      const crashFile = path.join(crashFolder, "crash.cjs");
      fs.writeFileSync(crashFile, source, "utf8");

      const json = runCli(["run", crashFile, "--json"]);
      assert.equal(json.status, 1);
      const location = JSON.parse(json.stdout).locations[0];
      assert.deepEqual(location, {
        function: null,
        file: "",
        line: 3,
        column: 15,
        raw: `${method} (${crashFile}:3:15)`,
      });

      const pretty = runCli(["run", crashFile, "--context"]);
      assert.equal(pretty.status, 1);
      assert.match(pretty.stdout, /LOCATION \(ambiguous\):/);
      assert.doesNotMatch(pretty.stdout, /CONTEXT:/);
      assert.ok(pretty.stdout.includes(method));
    }
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test("run preserves unambiguous computed method frames and context", () => {
  const tmpDir = fs.mkdtempSync(path.join(repoRoot, ".errlens-method-"));
  try {
    const crashFolder = path.join(tmpDir, "project backup)");
    fs.mkdirSync(crashFolder);
    const crashFile = path.join(crashFolder, "crash.cjs");
    fs.writeFileSync(
      crashFile,
      'const obj = { ["foo (bar)"]() {\n  const user = undefined;\n  return user.name;\n} };\nobj["foo (bar)"]();\n',
      "utf8"
    );

    const json = runCli(["run", crashFile, "--json"]);
    assert.equal(json.status, 1);
    assert.deepEqual(JSON.parse(json.stdout).locations[0], {
      function: "foo (bar)",
      file: crashFile,
      line: 3,
      column: 15,
    });

    const pretty = runCli(["run", crashFile, "--context"]);
    assert.equal(pretty.status, 1);
    assert.match(pretty.stdout, /LOCATION:/);
    assert.match(pretty.stdout, /CONTEXT:/);
    assert.match(pretty.stdout, /return user\.name;/);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test("run preserves UTF-8 stack paths split across stderr chunks", () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "errlens-utf8-"));
  try {
    const file = path.join(tmpDir, "split-stderr.mjs");
    fs.writeFileSync(
      file,
      [
        'process.stderr.write("TypeError: Cannot read properties of undefined\\n    at fn (/tmp/caf");',
        'process.stderr.write(Buffer.from([0xc3]));',
        'setTimeout(() => {',
        '  process.stderr.write(Buffer.from([0xa9]));',
        '  process.stderr.write(".js:2:3)\\n");',
        '  process.exitCode = 1;',
        '}, 250);',
      ].join("\n"),
      "utf8"
    );
    const result = runCli(["run", file, "--json"]);
    assert.equal(result.status, 1);
    const payload = JSON.parse(result.stdout);
    assert.equal(payload.count, 1);
    assert.deepEqual(payload.locations[0], {
      function: "fn",
      file: "/tmp/café.js",
      line: 2,
      column: 3,
    });
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test("run reports success for a script that exits cleanly", () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "errlens-cli-"));
  try {
    const okFile = path.join(tmpDir, "ok.js");
    fs.writeFileSync(okFile, "console.log('ok');\n", "utf8");

    const json = runCli(["run", okFile, "--json"]);
    assert.equal(json.status, 0);
    const payload = JSON.parse(json.stdout);
    assert.equal(payload.code, 0);
    assert.equal(payload.count, 0);

    const pretty = runCli(["run", okFile]);
    assert.equal(pretty.status, 0);
    assert.match(pretty.stdout, /Process finished successfully/);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test("analyze skips ambiguous frames only when every candidate is internal", () => {
  const tmpDir = fs.mkdtempSync(path.join(repoRoot, ".errlens-internal-"));
  try {
    const nextFile = path.join(tmpDir, "next.cjs");
    fs.writeFileSync(nextFile, "const user = undefined;\nconsole.log(user.name);\n");
    const internal = [
      "foo (node:internal/label) (node:internal/example:3:15)",
      "async foo (alias) (node:internal/label) (node:internal/example:3:15)",
      "foo ( node:internal/label) ( node:internal/example:3:15)",
    ];
    for (const first of internal) {
      const stack = `Cannot read properties of undefined\n    at ${first}\n    at next (${nextFile}:2:3)`;
      const result = runCli(["--context", "analyze", stack]);
      assert.equal(result.status, 1);
      assert.match(result.stdout, /LOCATION: next/);
      assert.doesNotMatch(result.stdout, /LOCATION \(ambiguous\)/);
      assert.match(result.stdout, /CONTEXT:/);
      assert.match(result.stdout, /console\.log\(user\.name\)/);

      const json = runCli(["analyze", stack, "--json"]);
      assert.deepEqual(JSON.parse(json.stdout).locations[0], {
        function: null,
        file: "",
        line: 3,
        column: 15,
        raw: first,
      });
    }

    for (const first of [
      "foo (node:internal/label) (/app/example:3:15)",
      "foo (/app/label) (node:internal/example:3:15)",
      "foo (node:a) (node:b) (/app/example:3:15)",
      "foo (node:a) (node:b) (file:///app/example:3:15)",
      "foo (node:a) (node:b) (src/example:3:15)",
    ]) {
      const stack = `Cannot read properties of undefined\n    at ${first}\n    at next (${nextFile}:2:3)`;
      const result = runCli(["--context", "analyze", stack]);
      assert.equal(result.status, 1);
      assert.match(result.stdout, /LOCATION \(ambiguous\):/);
      assert.doesNotMatch(result.stdout, /CONTEXT:/);
    }

    const onlyInternal = runCli([
      "analyze",
      `Cannot read properties of undefined\n    at ${internal[0]}`,
    ]);
    assert.equal(onlyInternal.status, 1);
    assert.match(onlyInternal.stdout, /LOCATION \(ambiguous\):/);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
