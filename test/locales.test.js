import test from "node:test";
import assert from "node:assert/strict";
import { findError } from "../lib/matcher.js";

const languages = ["en", "hi", "es", "fr", "de", "zh", "ja", "pt"];
const testError = "Cannot read properties of undefined";

const english = findError(testError, "en").matches[0];

for (const lang of languages) {
  test(`locale "${lang}" provides translated explanation`, () => {
    const result = findError(testError, lang);
    assert.ok(result.matches.length > 0, `expected a match for ${lang}`);
    const match = result.matches[0];
    assert.ok(match.explanation && match.explanation.length > 0);
    assert.ok(match.why && match.why.length > 0);
    assert.ok(match.fixes.length > 0);
    if (lang !== "en") {
      assert.notEqual(match.explanation, english.explanation);
    }
  });
}

test("unknown and unsafe language codes fall back to English", () => {
  for (const lang of ["xx", "../package", "__proto__"]) {
    const result = findError(testError, lang);
    assert.ok(result.matches.length > 0);
    assert.equal(result.matches[0].explanation, english.explanation);
  }
});
