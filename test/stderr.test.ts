import test from "node:test";
import assert from "node:assert/strict";
import { createStderrCollector } from "../bin/stderr.ts";
import { parseStackTrace } from "../lib/stack-parser.ts";

test("collects UTF-8 stack paths across every byte boundary", () => {
  const output = "TypeError: Cannot read properties of undefined\n    at fn (/tmp/café-😀.js:2:3)\n";
  const encoded = Buffer.from(output, "utf8");

  // Feed two known buffers directly instead of depending on OS pipe scheduling.
  for (let split = 1; split < encoded.length; split++) {
    const stderr = createStderrCollector();
    stderr.write(encoded.subarray(0, split));
    stderr.write(encoded.subarray(split));
    const collected = stderr.end();
    assert.equal(collected, output, `UTF-8 byte boundary ${split}`);
    assert.deepEqual(parseStackTrace(collected)[0], {
      function: "fn",
      file: "/tmp/café-😀.js",
      line: 2,
      column: 3,
    });
  }
});

test("flushes an incomplete trailing UTF-8 sequence on close", () => {
  const stderr = createStderrCollector();
  stderr.write(Buffer.from("prefix"));
  stderr.write(Buffer.from([0xe2, 0x82]));
  assert.equal(stderr.end(), "prefix�");
});
