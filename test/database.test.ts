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
  ["FATAL ERROR: Reached heap limit Allocation failed - JavaScript heap out of memory", "JavaScript heap out of memory"],
  ["Error [ERR_HTTP_HEADERS_SENT]: Cannot set headers after they are sent to the client", "Cannot set headers after they are sent"],
  ["Error: stdout maxBuffer length exceeded", "maxBuffer length exceeded"],
  ['TypeError [ERR_UNKNOWN_FILE_EXTENSION]: Unknown file extension ".ts" for /app/index.ts', "Unknown file extension"],
  ["Error [ERR_STREAM_WRITE_AFTER_END]: write after end", "write after end"],
  ["Error: EMFILE: too many open files, open '/tmp/x'", "EMFILE"],
  ["Error: ENOSPC: no space left on device, write", "ENOSPC"],
  ["Error: ENOTEMPTY: directory not empty, rmdir '/tmp/dist'", "ENOTEMPTY"],
  ["Error: EROFS: read-only file system, open '/app/out.txt'", "EROFS"],
  ["Error: getaddrinfo EAI_AGAIN api.example.com", "EAI_AGAIN"],
  ["Error: connect ENETUNREACH 2606:4700::1111:443", "ENETUNREACH"],
  ["Error: SELF_SIGNED_CERT_IN_CHAIN", "SELF_SIGNED_CERT_IN_CHAIN"],
  ["Error: certificate has expired", "certificate has expired"],
  ["Error: self signed certificate", "self signed certificate"],
  ['TypeError [ERR_INVALID_CHAR]: Invalid character in header content ["x-request-id"]', "Invalid character in header content"],
  ["Error: The module '/app/node_modules/bcrypt/lib/binding.node' was compiled against a different Node.js version using NODE_MODULE_VERSION 127.", "NODE_MODULE_VERSION"],
  ["AssertionError [ERR_ASSERTION]: Expected values to be strictly equal", "ERR_ASSERTION"],
  ["AbortError: This operation was aborted", "This operation was aborted"],
  ["SyntaxError: Unterminated template literal", "Unterminated template literal"],
  ["SyntaxError: Invalid shorthand property initializer", "Invalid shorthand property initializer"],
  ["SyntaxError: Invalid destructuring assignment target", "Invalid destructuring assignment target"],
  ["SyntaxError: Rest parameter must be last formal parameter", "Rest parameter must be last formal parameter"],
  ["TypeError: Cannot assign to read only property 'exports' of object '#<Object>'", "Cannot assign to read only property"],
  ["TypeError: Cannot mix BigInt and other types, use explicit conversions", "Cannot mix BigInt and other types"],
  ["TypeError: Cannot convert a Symbol value to a string", "Cannot convert a Symbol value to a string"],
  ["TypeError: Cannot use 'in' operator to search for 'id' in undefined", "Cannot use 'in' operator"],
  ["TypeError: Right-hand side of 'instanceof' is not callable", "Right-hand side of 'instanceof' is not callable"],
  ["TypeError: data is not async iterable", "is not async iterable"],
  ["Error: Network Error", "Network Error"],
  ['CastError: Cast to ObjectId failed for value "abc" (type string) at path "_id" for model "User"', "Cast to ObjectId failed"],
  ["PrismaClientInitializationError: Can't reach database server at `localhost:5432`", "Can't reach database server"],
  ['error: password authentication failed for user "postgres"', "password authentication failed for user"],
  ["Error: ER_ACCESS_DENIED_ERROR: Access denied for user 'root'@'localhost' (using password: YES)", "Access denied for user"],
  ["TokenExpiredError: jwt expired", "jwt expired"],
  ["JsonWebTokenError: invalid signature", "invalid signature"],
  ["Error: Cannot GET /api/users", "Cannot GET"],
  ['npm error Missing script: "dev"', "Missing script"],
  ["npm WARN EBADENGINE Unsupported engine { required: { node: '>=22' } }", "EBADENGINE"],
  ["error TS18046: 'err' is of type 'unknown'.", "is of type 'unknown'"],
  ["error TS1109: Expression expected.", "Expression expected"],
  ["error TS2365: Operator '+' cannot be applied to types 'string' and 'number'.", "cannot be applied to types"],
  ["error TS2451: Cannot redeclare block-scoped variable 'name'.", "Cannot redeclare block-scoped variable"],
  ["error TS2349: This expression is not callable.", "This expression is not callable"],
  ["error TS1484: 'User' is a type and must be imported using a type-only import when 'verbatimModuleSyntax' is enabled.", "must be imported using a type-only import"],
  ["error TS5097: An import path can only end with a '.ts' extension when 'allowImportingTsExtensions' is enabled.", "allowImportingTsExtensions"],
  ["Warning: Cannot update a component (`App`) while rendering a different component (`User`).", "Cannot update a component"],
  ["Error: Maximum update depth exceeded. This can happen when a component repeatedly calls setState inside componentWillUpdate or componentDidUpdate.", "Maximum update depth exceeded"],
  ["Error: Hydration failed because the initial UI does not match what was rendered on the server.", "Hydration failed"],
  ['[vite] Internal server error: Failed to resolve import "./missing" from "src/App.jsx". Does the file exist?', "Failed to resolve import"],
  ["Module not found: Error: Can't resolve './missing' in '/app/src'", "Can't resolve"],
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

test("matchedText preserves unusual Unicode characters that case-fold like ASCII", () => {
  // U+212A KELVIN SIGN lowercases to "k", so the filter matches "hook"
  // and the regex needs the `u` flag to recover the original text.
  const result = findError("Error: Invalid hoo\u212A call", "en");
  assert.equal(result.count, 1);
  assert.equal(result.matches[0].match, "Invalid hook call");
  assert.equal(result.matches[0].matchedText, "Invalid hoo\u212A call");
});
