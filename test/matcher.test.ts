import test from "node:test";
import assert from "node:assert/strict";
import { findError } from "../lib/matcher.ts";

test("empty input returns no matches", () => {
  assert.deepEqual(findError(""), { count: 0, matches: [] });
  assert.deepEqual(findError(null), { count: 0, matches: [] });
});

test("unknown error returns no matches", () => {
  assert.equal(findError("Something completely unrelated happened").count, 0);
});

test("short fragments and unrelated logs do not trigger fuzzy suggestions", () => {
  for (const input of ["  ", "error", "unknown", "undefined", "log ".repeat(500)]) {
    assert.deepEqual(findError(input), { count: 0, matches: [] });
  }
});

test("exact matches suppress fuzzy suggestions", () => {
  const { matches } = findError("is not a function\nCannot read propeties of undefined");
  assert.deepEqual(matches.map((m) => m.match), ["is not a function"]);
  assert.equal("score" in matches[0], false);
});

test("fuzzy matches preserve the message and use the requested locale", () => {
  const message = "Cannot read propeties of undefined";
  const input = `TypeError: ${message} (reading 'x')\n    at f (/tmp/test.js:2:4)`;
  const { matches } = findError(input, "es");
  const exact = findError("Cannot read properties of undefined", "es").matches[0];
  assert.equal(matches[0].match, exact.match);
  assert.equal(matches[0].matchedText, message);
  assert.equal(matches[0].explanation, exact.explanation);
});

test("partial phrases return at most three distinct matches in score order", () => {
  const { count, matches } = findError("cannot read propeties");
  assert.equal(count, 3);
  assert.equal(new Set(matches.map((m) => m.name)).size, count);
  let previous = 0;
  for (const { score } of matches) {
    assert.ok(score !== undefined && score >= previous && score <= 1);
    previous = score;
  }
});

test("finds a known error and preserves the matched text case", () => {
  const { count, matches } = findError(
    "TypeError: Cannot read properties of undefined (reading 'name')"
  );
  assert.ok(count >= 1);
  assert.equal(matches[0].matchedText, "Cannot read properties of undefined");
});

test("more specific match is sorted first", () => {
  const { matches } = findError(
    "Cannot read properties of undefined is not a function"
  );
  assert.ok(matches.length >= 2);
  const lengths = matches.map((m) => m.match.length);
  assert.deepEqual(lengths, [...lengths].sort((a, b) => b - a));
});

test("duplicate names are removed", () => {
  const { matches } = findError(
    "TypeError: Cannot read properties of undefined"
  );
  const names = matches.map((m) => m.name);
  assert.equal(new Set(names).size, names.length);
  assert.equal(matches.length, 1);
});

test("non-string input is coerced", () => {
  const { count } = findError(new Error("is not a function"));
  assert.ok(count >= 1);
});
