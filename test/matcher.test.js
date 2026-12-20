import test from "node:test";
import assert from "node:assert/strict";
import { findError } from "../lib/matcher.js";

test("empty input returns no matches", () => {
  assert.deepEqual(findError(""), { count: 0, matches: [] });
  assert.deepEqual(findError(null), { count: 0, matches: [] });
});

test("unknown error returns no matches", () => {
  assert.equal(findError("Something completely unrelated happened").count, 0);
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
