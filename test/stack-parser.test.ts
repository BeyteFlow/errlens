import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { pathToFileURL } from "node:url";
import {
  parseStackTrace,
  parseFrame,
  sourceSnippet,
  isInternalLocation,
} from "../lib/stack-parser.ts";

const multiLineStack = `TypeError: Cannot read properties of undefined (reading 'foo')
    at readFoo (/home/user/app/src/index.js:12:5)
    at Module._compile (node:internal/modules/cjs/loader:1256:14)
    at Object.Module._extensions..js (node:internal/modules/cjs/loader:1311:10)
    at Module.load (node:internal/modules/cjs/loader:1118:16)
    at Function.Module._load (node:internal/modules/cjs/loader:988:28)
    at Function.executeUserEntryPoint [as runMain] (node:internal/modules/run_main:134:12)
    at node:internal/main/run_main_module:28:49`;

test("parses all frames of a multi-line stack", () => {
  const frames = parseStackTrace(multiLineStack);
  assert.equal(frames.length, 7);
  assert.equal(frames[0].function, "readFoo");
  assert.ok(frames[0].file.endsWith("src/index.js"));
  assert.equal(frames[0].line, 12);
  assert.equal(frames[0].column, 5);
  assert.equal(frames[1].file, "node:internal/modules/cjs/loader");
  assert.equal(frames[6].function, null);
});

test("parses frames without function name, async frames, parens and file URLs", () => {
  const bare = parseStackTrace("    at /home/user/app/src/index.js:40:3");
  assert.equal(bare.length, 1);
  assert.equal(bare[0].function, null);
  assert.equal(bare[0].line, 40);

  const asyncFrames = parseStackTrace(
    "    at async processBatch (/home/user/app/src/worker.js:9:14)"
  );
  assert.equal(asyncFrames.length, 1);
  assert.equal(asyncFrames[0].function, "processBatch");
  assert.equal(asyncFrames[0].line, 9);

  const parenFrames = parseStackTrace(
    "    at Object.<anonymous> (C:\\Users\\Dell\\Work (copy)\\app.js:3:20)"
  );
  assert.equal(parenFrames.length, 1);
  assert.equal(parenFrames[0].function, "Object.<anonymous>");
  assert.ok(parenFrames[0].file.endsWith("Work (copy)\\app.js"));
  assert.equal(parenFrames[0].line, 3);

  const urlFrames = parseStackTrace(
    "Error: boom\n    at file:///home/user/app/dist/main.js:3:7"
  );
  assert.equal(urlFrames.length, 1);
  assert.equal(urlFrames[0].file, "file:///home/user/app/dist/main.js");
});

test("preserves absolute stack paths containing unmatched parentheses", () => {
  for (const file of [
    "/home/user/project (backup/app.js",
    "/home/user/project backup)/app.js",
    "C:\\Users\\Dell\\project (backup\\app.js",
    "C:\\Users\\Dell\\project backup)\\app.js",
    "file:///home/user/project%20(backup/app.mjs",
    "file:///home/user/project%20backup)/app.mjs",
  ]) {
    assert.deepEqual(parseStackTrace(`    at readFoo (${file}:12:5)`), [
      { function: "readFoo", file, line: 12, column: 5 },
    ]);
  }
});

test("preserves balanced wrappers and relative paths", () => {
  assert.deepEqual(
    parseStackTrace("    at readFoo (alias) (src/project (backup)/app.js:12:5)"),
    [
      {
        function: "readFoo (alias)",
        file: "src/project (backup)/app.js",
        line: 12,
        column: 5,
      },
    ]
  );
  assert.deepEqual(parseStackTrace("    at readFoo ( /home/user/app.js:1:2 )"), [
    { function: "readFoo", file: "/home/user/app.js", line: 1, column: 2 },
  ]);
});

test("keeps ambiguous path-like groups raw instead of guessing their separator", () => {
  // Both readings of these lines are valid: a path containing ") (/" or
  // a computed label ending in a path-like group. The same rule applies
  // even when a suffix looks like a balanced wrapper.
  for (const raw of [
    "crash (/app/project backup) (/archive)/crash.cjs:3:15)",
    "foo (/bar) (/app/project backup)/crash.cjs:1:70)",
    "foo (/bar) (/app/crash.cjs:1:70)",
    "foo (/bar) suffix (/app/project (backup/crash.cjs:1:70)",
    "foo (/bar) (alias) (C:\\Users\\Dell\\project (backup\\crash.cjs:1:70)",
    "foo (/bar) (file:///app/project%20backup)/crash.mjs:1:70)",
  ]) {
    const line = raw.startsWith("crash") ? 3 : 1;
    const column = raw.startsWith("crash") ? 15 : 70;
    assert.deepEqual(parseFrame(raw), { function: null, file: "", line, column, raw });
    assert.deepEqual(parseStackTrace(`    at ${raw}\n    at next (/app/next.cjs:2:3)`), [
      { function: null, file: "", line, column, raw },
      { function: "next", file: "/app/next.cjs", line: 2, column: 3 },
    ]);
  }
});

test("preserves async text in an ambiguous raw frame", () => {
  assert.deepEqual(parseStackTrace("    at async foo (/bar) (/app.js:1:2)"), [
    {
      function: null,
      file: "",
      line: 1,
      column: 2,
      raw: "async foo (/bar) (/app.js:1:2)",
    },
  ]);
});

test("preserves unambiguous parenthesized labels and locations", () => {
  for (const fn of ["foo (bar)", "foo (bar) suffix", "foo (bar) (alias)"]) {
    for (const file of [
      "/app/crash.cjs",
      "/app/project (backup/crash.cjs",
      "/app/project backup)/crash.cjs",
      "/app/project (/archive)/crash.cjs",
      "C:\\Users\\Dell\\project (backup\\crash.cjs",
      "file:///app/project%20backup)/crash.mjs",
    ]) {
      assert.deepEqual(parseStackTrace(`    at ${fn} (${file}:1:70)`), [
        { function: fn, file, line: 1, column: 70 },
      ]);
    }
  }

  for (const file of [
    "/app/project (/archive)/crash.cjs",
    "/app/project (/archive/crash.cjs",
    "/app/project backup)/another (/archive)/crash.cjs",
  ]) {
    assert.deepEqual(parseStackTrace(`    at foo (${file}:1:70)`), [
      { function: "foo", file, line: 1, column: 70 },
    ]);
  }
});

test("keeps ambiguous frames with non-absolute trailing locations raw", () => {
  for (const raw of [
    "foo (/api) (src/app.js:1:2)",
    "foo (/api) (../src/app.js:1:2)",
    "foo (/api) (app.js:1:2)",
    "foo (/api) (eval at x (/app.js:1:2):1:2)",
    "foo (/api) (eval at x (/app.js:1:2), <anonymous>:1:2)",
    "foo (/api) (webpack-internal:///app.js:1:2)",
    "foo (C:\\Users\\Dell\\api) (src/app.js:1:2)",
    "foo (node:internal/label) (src/app.js:1:2)",
    "foo (/api) (alias) (src/app (copy):1:2)",
    "foo (/app/project backup) (archive/crash.cjs:1:2)",
  ]) {
    assert.deepEqual(parseStackTrace(`    at ${raw}`), [
      { function: null, file: "", line: 1, column: 2, raw },
    ]);
  }
});

test("does not classify an unclosed internal candidate group as internal", () => {
  for (const raw of [
    "foo (node:a) (node:b (/app/crash.cjs:3:15)",
    "foo (node:a) (node:b (src/crash.cjs:3:15)",
  ]) {
    assert.equal(isInternalLocation({ function: null, file: "", line: 3, column: 15, raw }), false);
  }
  const internal = "foo (node:a) (node:b:3:15)";
  assert.equal(
    isInternalLocation({ function: null, file: "", line: 3, column: 15, raw: internal }),
    true
  );
});

test("keeps ambiguous frames raw when the final group is unclosed", () => {
  for (const [raw, column] of [
    ["foo (/api) (alias (src/app.js:1:33)", 33],
    ["foo (/api) (alias (nested (../src/app.js:1:34)", 34],
    ["foo (node:internal/label) (alias (src/app.js:1:35)", 35],
  ] as const) {
    const frames = parseStackTrace(`    at ${raw}`);
    assert.deepEqual(frames, [
      { function: null, file: "", line: 1, column, raw },
    ]);
    assert.equal(isInternalLocation(frames[0]), false);
  }
});

test("classifies ambiguous frames as internal when every candidate is internal", () => {
  for (const [raw, expected] of [
    ["foo (node:internal/label) (<anonymous>:1:44)", true],
    ["foo (node:internal/label) (internal/test.js:1:44)", true],
    ["foo (node:internal/label) (src/app.js:1:44)", false],
    ["foo (/api) (<anonymous>:1:44)", false],
  ] as const) {
    const frames = parseStackTrace(`    at ${raw}`);
    assert.deepEqual(frames, [
      { function: null, file: "", line: 1, column: 44, raw },
    ]);
    assert.equal(isInternalLocation(frames[0]), expected);
  }
});

test("keeps nested application locations eligible inside apparently balanced groups", () => {
  for (const label of ["node:a", "internal/label"]) {
    for (const file of [
      "/app/project backup)/crash.cjs",
      "src/project backup)/crash.cjs",
      "C:\\app\\project backup)\\crash.cjs",
    ]) {
      const raw = `foo (${label}) (<anonymous> (${file}:1:29)`;
      const frames = parseStackTrace(`    at ${raw}`);
      assert.equal(frames.length, 1);
      assert.equal(isInternalLocation(frames[0]), false, raw);
      assert.equal(
        isInternalLocation({ function: null, file: "", line: 1, column: 29, raw }),
        false,
        raw
      );
      if (!file.startsWith("C:")) {
        assert.deepEqual(frames, [
          { function: null, file: "", line: 1, column: 29, raw },
        ]);
      }
    }
  }

  for (const raw of [
    "foo (node:a) (node:b:1:29)",
    "foo (internal/label) (<anonymous>:1:29)",
    "foo (<anonymous>) (internal/test.js:1:29)",
    "foo (node:a) (node:b (node:c):1:29)",
    "foo (label) (node:a) (node:b:1:29)",
  ]) {
    assert.equal(
      isInternalLocation({ function: null, file: "", line: 1, column: 29, raw }),
      true,
      raw
    );
  }
});

test("returns [] for empty input and non-frames", () => {
  assert.deepEqual(parseStackTrace(""), []);
  assert.deepEqual(parseStackTrace("TypeError: nothing here"), []);
  assert.equal(parseFrame("not a frame"), null);
});

test("only treats 'at' followed by whitespace as a frame marker", () => {
  // "at" must be a whole word; "atfoo", "at" alone, and "at/path" are not frames.
  assert.deepEqual(parseStackTrace("atfoo (/x.js:1:1)"), []);
  assert.deepEqual(parseStackTrace("    at"), []);
  assert.deepEqual(parseStackTrace("at/x.js:1:1"), []);
  assert.deepEqual(parseStackTrace("async at /x.js:1:1"), []);

  // "async" is only stripped when it is a separate word.
  const spaced = parseStackTrace("    at   /x.js:1:2");
  assert.equal(spaced.length, 1);
  assert.equal(spaced[0].file, "/x.js");

  const asyncWord = parseStackTrace("    at async run (/x.js:2:3)");
  assert.equal(asyncWord.length, 1);
  assert.equal(asyncWord[0].function, "run");

  const asyncName = parseStackTrace("    at asyncRunner (/x.js:4:5)");
  assert.equal(asyncName.length, 1);
  assert.equal(asyncName[0].function, "asyncRunner");
});

test("source snippets, bounds and safety checks", () => {
  const tmpDir = fs.mkdtempSync(
    path.join(process.cwd(), ".errlens-stack-test-")
  );
  const outsideDir = fs.mkdtempSync(path.join(os.tmpdir(), "errlens-outside-"));

  try {
    const tmpFile = path.join(tmpDir, "sample.js");
    const tmpContent = [
      "const data = getData();",
      "const user = data.user;",
      "const name = user.name;",
      "console.log(name);",
      "module.exports = { name };",
    ].join("\n");
    fs.writeFileSync(tmpFile, tmpContent, "utf8");

    const outsideFile = path.join(outsideDir, "secret.js");
    fs.writeFileSync(outsideFile, 'console.log("SECRET")', "utf8");

    const snippet = sourceSnippet(tmpFile, 3, 2);
    assert.ok(snippet !== null);
    assert.equal(snippet.start, 1);
    assert.equal(snippet.end, 5);
    assert.equal(snippet.lines.length, 5);
    assert.equal(snippet.lines[2].isErrorLine, true);
    assert.equal(snippet.lines[2].number, 3);

    const snippetTop = sourceSnippet(tmpFile, 1, 2);
    assert.ok(snippetTop !== null);
    assert.equal(snippetTop.start, 1);
    assert.equal(snippetTop.lines.length, 3);

    const snippetBottom = sourceSnippet(tmpFile, 5, 2);
    assert.ok(snippetBottom !== null);
    assert.equal(snippetBottom.end, 5);
    assert.equal(snippetBottom.lines.length, 3);

    assert.equal(sourceSnippet(path.join(tmpDir, "nope.js"), 1, 2), null);
    assert.equal(
      sourceSnippet("node:internal/modules/cjs/loader", 1, 2),
      null
    );
    assert.equal(sourceSnippet(tmpFile, 0, 2), null);

    // Security: outside-root rejected
    assert.equal(sourceSnippet(outsideFile, 1, 2), null);
    assert.equal(sourceSnippet(pathToFileURL(outsideFile).href, 1, 2), null);

    // Security: non-regular file (directory) rejected
    assert.equal(sourceSnippet(tmpDir, 1, 2), null);

    // Security: symlink escape rejected
    const linkPath = path.join(tmpDir, "escape-link");
    let symlinkOk = false;
    try {
      fs.symlinkSync(outsideDir, linkPath, "junction");
      symlinkOk = true;
    } catch {
      symlinkOk = false;
    }
    assert.ok(symlinkOk, "symlink created");
    assert.equal(sourceSnippet(path.join(linkPath, "secret.js"), 1, 2), null);

    // Security: oversized file rejected
    const bigFile = path.join(tmpDir, "big.js");
    fs.writeFileSync(bigFile, "x".repeat(512 * 1024), "utf8");
    assert.equal(sourceSnippet(bigFile, 1, 2), null);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
    fs.rmSync(outsideDir, { recursive: true, force: true });
  }
});
