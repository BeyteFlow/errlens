import test from "node:test";
import assert from "node:assert/strict";
import { findError } from "../lib/matcher.ts";

interface TsErrorCase {
  input: string;
  expected: string;
  single?: boolean;
}

const tsErrors: TsErrorCase[] = [
  { input: "TS2322: Type 'number' is not assignable to type 'string'.", expected: "is not assignable to type" },
  { input: "Property 'name' does not exist on type 'User'.", expected: "does not exist on type" },
  { input: "Argument of type 'number' is not assignable to parameter of type 'string'.", expected: "is not assignable to parameter of type" },
  { input: "Module '\"./utils\"' has no exported member 'foo'.", expected: "module '\"", single: true },
  { input: "Object is possibly 'null'.", expected: "Object is possibly 'null'" },
  { input: "Object is possibly 'undefined'.", expected: "Object is possibly 'undefined'" },
  { input: "Parameter 'name' implicitly has an 'any' type.", expected: "implicitly has an 'any' type" },
  { input: "Not all code paths return a value.", expected: "Not all code paths return a value" },
  { input: "This comparison appears to be unintentional.", expected: "This comparison appears to be unintentional" },
  { input: "Type 'number' must have a '[Symbol.iterator]()' method that returns an iterator.", expected: "'[Symbol.iterator]()'" },
  { input: "Namespace 'React' has no exported member 'FC'.", expected: "namespace '", single: true },
  { input: "TS2554: Expected 2 arguments, but got 1.", expected: "arguments, but got" },
  { input: "No overload matches this call.", expected: "No overload matches this call" },
  { input: "Cannot find global type 'NodeJS'.", expected: "Cannot find global type" },
];

for (const { input, expected, single } of tsErrors) {
  test(`TS error: ${input.slice(0, 60)}`, () => {
    const result = findError(input, "en");
    assert.ok(result.count > 0, `expected at least one match for: ${input}`);
    const topMatch = result.matches[0];
    const nameMatch =
      topMatch.name.includes(expected) || topMatch.match.includes(expected);
    assert.ok(
      nameMatch,
      `expected top match to contain "${expected}", got: ${result.matches.map((m) => m.name).join(", ")}`
    );
    if (single) {
      assert.equal(result.count, 1, `expected exactly one match for: ${input}`);
    }
  });
}
