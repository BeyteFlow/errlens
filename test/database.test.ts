import test from "node:test";
import assert from "node:assert/strict";
import database from "../lib/database.json" with { type: "json" };
import { findError, loadLocale } from "../lib/matcher.ts";

interface ErrorEntry {
  name: string;
  match: string;
  explanation: string;
  why: string;
  fixes: string[];
  example: string;
}

const entries = database as ErrorEntry[];

test("every database entry has the required non-empty fields", () => {
  for (const entry of entries) {
    const label = entry.name || "(unnamed entry)";
    for (const field of ["name", "match", "explanation", "why", "example"] as const) {
      assert.equal(typeof entry[field], "string", `${label}: ${field} must be a string`);
      assert.ok(entry[field].trim().length > 0, `${label}: ${field} must not be empty`);
    }
    assert.ok(Array.isArray(entry.fixes), `${label}: fixes must be an array`);
    assert.ok(entry.fixes.length > 0, `${label}: fixes must not be empty`);
    for (const fix of entry.fixes) {
      assert.ok(typeof fix === "string" && fix.trim().length > 0, `${label}: fixes must be non-empty strings`);
    }
  }
});

test("en locale is in sync with the database (run scripts/extractlocals.ts)", () => {
  const en = loadLocale("en");
  for (const entry of entries) {
    const key = entry.match;
    assert.ok(en[`${key}__explanation`], `missing en explanation for "${key}"`);
    assert.ok(en[`${key}__why`], `missing en why for "${key}"`);
    entry.fixes.forEach((_, i) => {
      assert.ok(en[`${key}__fix_${i}`], `missing en fix ${i} for "${key}"`);
    });
  }
});

const newErrorCases: Array<[string, string]> = [
  ["TypeError: Cannot read properties of null (reading 'name')", "Cannot read properties of null"],
  ["TypeError: Cannot set properties of undefined (setting 'x')", "Cannot set properties of undefined"],
  ["TypeError: Cannot set properties of null (setting 'textContent')", "Cannot set properties of null"],
  ["TypeError: User is not a constructor", "is not a constructor"],
  ["TypeError: Cannot destructure property 'name' of 'user' as it is undefined.", "Cannot destructure property"],
  ["TypeError: Reduce of empty array with no initial value", "Reduce of empty array with no initial value"],
  ["RangeError: Invalid array length", "Invalid array length"],
  ["RangeError: Invalid time value", "Invalid time value"],
  ["SyntaxError: Invalid regular expression: /[/: Unterminated character class", "Invalid regular expression"],
  ["TypeError: Do not know how to serialize a BigInt", "Do not know how to serialize a BigInt"],
  ["TypeError: Class constructor User cannot be invoked without 'new'", "cannot be invoked without 'new'"],
  ["ReferenceError: Cannot access 'user' before initialization", "before initialization"],
  ["TypeError: Invalid URL", "Invalid URL"],
  ["TypeError: Failed to fetch", "Failed to fetch"],
  ["SyntaxError: Unexpected identifier 'name'", "Unexpected identifier"],
  ["SyntaxError: Unexpected token '}'", "Unexpected token"],
  ["SyntaxError: Missing catch or finally after try", "Missing catch or finally after try"],
  ["SyntaxError: Illegal return statement", "Illegal return statement"],
  ["ReferenceError: Invalid left-hand side in assignment", "Invalid left-hand side in assignment"],
  ["SyntaxError: Cannot use import statement outside a module", "Cannot use import statement outside a module"],
  ["Error [ERR_MODULE_NOT_FOUND]: Cannot find package 'express' imported from /app/index.js", "Cannot find package"],
  ["SyntaxError: The requested module './utils.js' does not provide an export named 'foo'", "does not provide an export named"],
  ["Error [ERR_REQUIRE_ESM]: require() of ES Module /app/node_modules/chalk/source/index.js", "require() of ES Module"],
  ['TypeError [ERR_INVALID_ARG_TYPE]: The "path" argument must be of type string', "ERR_INVALID_ARG_TYPE"],
  ["Error: error:0308010C:digital envelope routines::unsupported", "digital envelope routines::unsupported"],
  ["Error: EISDIR: illegal operation on a directory, read", "EISDIR"],
  ["Error: EPERM: operation not permitted, open 'C:\\file.txt'", "EPERM"],
  ["Error: ETIMEDOUT", "ETIMEDOUT"],
  ["Error: read ECONNRESET", "ECONNRESET"],
  ["npm ERR! code ERESOLVE", "ERESOLVE"],
  ["npm error code E404", "code E404"],
  ["Error: Invalid hook call. Hooks can only be called inside of the body of a function component.", "Invalid hook call"],
  ["Error: Rendered more hooks than during the previous render.", "Rendered more hooks than during the previous render"],
  ["Error: Objects are not valid as a React child (found: object with keys {name})", "Objects are not valid as a React child"],
  ["Error: Too many re-renders. React limits the number of renders to prevent an infinite loop.", "Too many re-renders"],
  ['Warning: Each child in a list should have a unique "key" prop.', "Each child in a list should have a unique"],
];

for (const [input, expectedMatch] of newErrorCases) {
  test(`database covers: ${expectedMatch}`, () => {
    const result = findError(input, "en");
    assert.ok(result.count > 0, `expected a match for: ${input}`);
    const found = result.matches.some(
      (m) => m.match === expectedMatch || m.match.includes(expectedMatch)
    );
    assert.ok(
      found,
      `expected "${expectedMatch}" in matches, got: ${result.matches.map((m) => m.match).join(", ")}`
    );
  });
}

test("whitespace and casing variations of an error still match", () => {
  const irregular = findError("typeerror: cannot  read\nproperties\t of   null", "en");
  assert.equal(irregular.count, 1);
  assert.equal(irregular.matches[0].match, "Cannot read properties of null");
  assert.equal(irregular.matches[0].matchedText, "cannot  read\nproperties\t of   null");

  const spaced = findError("Error:   EPERM:   operation not permitted", "en");
  assert.equal(spaced.matches[0].match, "EPERM");
});
