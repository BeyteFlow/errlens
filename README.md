# ErrLens 🔍  
> **Translate cryptic JavaScript errors into human-readable solutions instantly.**

<p align="center">
  <img src="assets/errlens.png" width="500">
</p>
</br>
</br>

<p align="center">
  <!-- GitHub Badges -->
  <img src="https://img.shields.io/github/stars/BeyteFlow/errlens?style=for-the-badge" alt="GitHub stars">
  <img src="https://img.shields.io/github/forks/BeyteFlow/errlens?style=for-the-badge" alt="GitHub forks">
  <img src="https://img.shields.io/github/issues/BeyteFlow/errlens?style=for-the-badge" alt="GitHub issues">
  <img src="https://img.shields.io/github/license/BeyteFlow/errlens?style=for-the-badge" alt="GitHub license">
  <img src="https://img.shields.io/github/issues-pr/BeyteFlow/errlens?style=for-the-badge" alt="Open PRs">
  
  <!-- npm Badges -->
  <br>
  <img src="https://img.shields.io/npm/v/errlens?style=for-the-badge" alt="npm version">
  <img src="https://img.shields.io/npm/dm/errlens?style=for-the-badge" alt="npm downloads">
  <img src="https://img.shields.io/github/v/tag/BeyteFlow/errlens?style=for-the-badge" alt="Git tag version">
  <img src="https://img.shields.io/node/v/errlens?style=for-the-badge" alt="Node.js version">
</p>
**ErrLens** is a professional-grade CLI utility designed to eliminate developer frustration. It intercepts Node.js crashes, analyzes stack traces, and delivers plain-English explanations with actionable fixes—directly in your terminal.

---
</br>
</br>
</br>
<p align="center">
  <img src="assets/terminal.png" width="800">
</p>
</br>
</br>

---

## 🎬 Live Demo

**Automatic Error Monitoring (`errlens run test.js`):**

![ErrLens Run Demo](assets/errlens-run.gif)

**Manual Error Analysis (`errlens analyze "..."`):**

![ErrLens Analyze Demo](assets/errlens-analyze.gif)

---

## 🌟 Key Features

- 🚀 **Instant Diagnostics** – No more context-switching to Google or StackOverflow.  
- 🔄 **Live Monitoring** – Catch errors in real-time using the `errlens run` command.  
- 🧠 **Substring Matching Engine** – Matches error phrases case-insensitively, preferring the most specific phrase first.  
- 🎨 **Beautiful UI** – High-visibility terminal output powered by `boxen` and `chalk`.  
- 🎭 **Color Themes** – 5 built-in themes (`default`, `minimal`, `high-contrast`, `dracula`, `monokai`).  
- 🔍 **Verbose Mode** – Extra diagnostic details with `--verbose` for debugging custom patterns.  
- 📍 **Stack Trace Parsing** – Extract file/line/column from stack traces, with source snippets via `--context`.  
- 🤖 **CI/CD Ready** – Export raw data via `--json` for automated error reporting.  

---

## 📦 Installation

Install globally via npm to use the `errlens` command anywhere in your terminal:

```bash
npm install -g errlens
```

---

## ⚡ Quick Start
```bash
# Analyze an error message
errlens analyze "TypeError: Cannot read property 'name' of undefined"

# Run a script with error monitoring
errlens run your-script.js

# Get JSON output for CI/CD pipelines
errlens analyze "is not a function" --json

# Analyze an error in Hindi
errlens analyze "Cannot read properties of undefined" --lang hi

# Run a script with output in Spanish
errlens run app.js --lang es

# Use a color theme
errlens analyze "is not a function" --theme dracula

# Show verbose diagnostic info
errlens analyze "Cannot read properties of undefined" --verbose

# Show the source location and context from a stack trace
errlens analyze "TypeError: arr is not a function
  at handleData (src/index.ts:12:5)
  at main (src/index.ts:20:3)" --context

# Print stack-trace locations to JSON
errlens analyze "TypeError: arr is not a function
  at handleData (src/index.ts:12:5)" --json
```

---

## 🛠 Usage

### Available Commands

```bash
errlens run <file> [options]              # Run a script and analyze any crashes
errlens analyze <error> [options]         # Analyze a specific error message
errlens --version                         # Show version information
errlens --help                            # Show help
```

### Options

| Flag | Description |
|------|-------------|
| `--json` | Output raw JSON (no colors, no boxes) — perfect for CI/CD pipelines |
| `--theme <name>` | Pick a color theme (see the Color Themes section below) |
| `--verbose` | Show extra diagnostic info for each matched error |
| `--context` | Show a source snippet around the error location parsed from the stack trace |
| `--lang <code>` | Output language (e.g. `hi`, `es`, `fr`) — available on `run` and `analyze` |

### 1️⃣ Automatic Monitoring (The "Pro" Way)

Run your script through ErrLens. If it crashes, ErrLens intercepts the error and explains the fix before the process exits.

```bash
errlens run your-app.js
```

---

### 2️⃣ Manual Analysis

Found a weird error in your logs? Just paste the message:

```bash
errlens analyze "TypeError: Cannot read properties of undefined"
```

---

### 3️⃣ Pipeline Integration

Get machine-readable results for your own tooling or automated reports:

```bash
errlens analyze "is not a function" --json
```

Run a script and write the JSON report directly to a file in CI:

```bash
errlens run test.js --json > ci-report.json
```

In `--json` mode, ErrLens prints only JSON (no spinner, colors, or terminal boxes).

Example response from `run`:

```json
{
  "code": 0,
  "count": 0,
  "matches": [],
  "locations": []
}
```

Example response from `analyze <errorString>` (match found):

```json
{
  "code": 1,
  "count": 1,
  "matches": [
    {
      "name": "TypeError: Cannot read properties of undefined",
      "match": "Cannot read properties of undefined",
      "explanation": "You are trying to access a property on a variable that is currently empty.",
      "why": "The variable wasn't initialized, or an API call hasn't finished yet.",
      "fixes": [
        "Use optional chaining: user?.name",
        "Set a default value: data || []"
      ],
      "example": "const name = user?.name || 'Guest';"
    }
  ],
  "locations": [
    {
      "function": "readFoo",
      "file": "/home/user/app/src/index.js",
      "line": 12,
      "column": 5
    }
  ]
}
```

`locations` is an array of stack frames parsed from the error. When no stack trace is present, it is an empty array.

ErrLens scans for top-level ` (` separators after completed groups, treating nested groups and slash-separated continuations as part of the current location. If more than one separator found this way could introduce an absolute path, file URL, or Node location, the boundary is ambiguous: the apparent label can also be part of a path containing `) (`. A final wrapper containing a relative path, eval location, or bundler location can also create this ambiguity after a path-like label. ErrLens preserves the unsplit frame text (after `at `) in an optional `raw` field, sets `function` to `null` and `file` to an empty string, and retains the known line and column. It does not guess a file based on local file existence. Normal location objects retain their existing shape.

#### Stack Trace Context

When the error string contains a Node-style stack trace, ErrLens extracts the frame details (function name, file, line, column) automatically. Use `--context` to print a 5-line snippet around the first application frame:

```bash
errlens analyze "TypeError: arr.join is not a function
  at handleData (src/index.ts:12:5)
  at main (src/index.ts:20:3)" --context
```

```text
📍 LOCATION: handleData (src/index.ts:12:5)
📍 CONTEXT: src/index.ts:12
   10  const raw = fetchRows();
   11  const rows = raw.map(normalize);
   12 > const output = rows.join(',');
   13  return output;
   14  }
```

Internal frames (`node:internal/...`, `at <anonymous>`) are skipped when choosing the context location. An ambiguous location that is not classified as internal is shown as `LOCATION (ambiguous)` without a source snippet; a later frame is not substituted for it. Ambiguous locations classified as internal are skipped, and a later application frame may be displayed with its source snippet. Source snippets are only read from regular files inside the current working directory: `file://` locations are decoded, but paths outside the project root, symlink escapes, non-regular files, and files over 256 KiB are rejected and no snippet is shown.

Exit codes (useful for CI):

- `run <file>` exits with the child process exit code.
- `analyze <errorString>` exits with `1` when matches are found (intentional, so CI can fail when known errors are detected), otherwise `0`.

This follows Unix conventions where `0` means success and non-zero means failure. If you prefer success-on-detection in CI, invert the check in your pipeline logic (for example, treat exit code `1` from `analyze <errorString>` as a pass condition).

---

### 4️⃣ Color Themes

ErrLens ships with several built-in color themes. Use the `--theme` flag to switch between them:

```bash
errlens analyze "TypeError: Cannot read properties of undefined" --theme dracula
errlens run app.js --theme high-contrast
errlens analyze "is not a function" --theme monokai
```

#### Available Themes

| Theme | Description |
|-------|-------------|
| `default` | Cyan-bordered, colorful theme (the classic ErrLens look) |
| `minimal` | Grayscale — clean, distraction-free output |
| `high-contrast` | Bright colors on dark terminals for accessibility |
| `dracula` | Magenta/pink palette inspired by the Dracula color scheme |
| `monokai` | Yellow/green palette inspired by Monokai |

> **Tip:** Combine `--theme` with `--verbose` for the most detailed output:
> ```bash
> errlens analyze "Cannot read properties of undefined" --theme dracula --verbose
> ```

When using `--json`, themes are ignored — you always get clean machine-readable output.

#### Runtime Injection Themes

When using `errlens/injector` or `errlens/auto` in your own code, set themes via environment variables:

```bash
ERRLENS_THEME=monokai ERRLENS_VERBOSE=1 node app.js
```

---

### 5️⃣ Verbose Mode

Add `--verbose` to see extra diagnostic details alongside each error match:

```bash
errlens analyze "Cannot read properties of undefined" --verbose
```

Verbose output adds:
- **MATCH:** the exact substring that triggered the database lookup
- **LENGTH:** character count of the match phrase
- **KEY:** the internal database key used

This is useful when debugging custom error patterns or contributing new entries to the database.

---

### 6️⃣ Multilingual Support

ErrLens supports error explanations in multiple languages using the `--lang` flag.

**Default behavior:** English (`en`) is used when `--lang` is not specified.
```bash
# Run a file and get explanation in Hindi
errlens run app.js --lang hi

# Analyze an error string in Spanish
errlens analyze "Cannot read properties of undefined" --lang es

# Run a file and get explanation in Japanese
errlens run app.js --lang ja
```

#### 🌍 Supported Languages

| Language   | Code |
|------------|------|
| English    | `en` |
| Hindi      | `hi` |
| Spanish    | `es` |
| French     | `fr` |
| German     | `de` |
| Chinese    | `zh` |
| Japanese   | `ja` |
| Portuguese | `pt` |

> 💡 **Tip:** Combine with `--json` for multilingual CI/CD pipeline output:
> ```bash
> errlens analyze "is not a function" --lang fr --json
> ```

---

## 📚 Error Coverage

ErrLens ships **158** built-in error explanations in `lib/database.json`. Matching is case-insensitive and whitespace-insensitive (line-wrapped or oddly spaced messages still match), and the longest, most specific phrase wins.

| Category | Example errors |
|----------|----------------|
| Runtime / Type errors | `Cannot read properties of undefined` / `null`, `Cannot set properties of undefined` / `null`, `x is not a constructor`, `Cannot destructure property`, `Reduce of empty array with no initial value`, `Invalid array length`, `Invalid time value`, `Invalid regular expression`, `Do not know how to serialize a BigInt`, `Class constructor ... cannot be invoked without 'new'`, `Invalid URL`, `Failed to fetch`, `Cannot assign to read only property`, `Cannot mix BigInt and other types`, `Cannot convert a Symbol value to a string`, `Cannot use 'in' operator`, `Right-hand side of 'instanceof' is not callable`, `is not async iterable` |
| Reference / scope | `is not defined`, `Cannot access 'x' before initialization`, `Invalid left-hand side in assignment`, `require is not defined` |
| Syntax errors | `Unexpected identifier`, `Unexpected token`, `Unexpected end of input`, `Missing catch or finally after try`, `Illegal return statement`, `Invalid or unexpected token`, `... has already been declared`, `Unterminated template literal`, `Invalid shorthand property initializer`, `Invalid destructuring assignment target`, `Rest parameter must be last formal parameter` |
| Modules / ESM | `Cannot find module`, `Cannot find package`, `does not provide an export named`, `require() of ES Module`, `Cannot use import statement outside a module`, `Unknown file extension` |
| Node.js / system | `ENOENT`, `EACCES`, `EPERM`, `EISDIR`, `EMFILE`, `ENOSPC`, `ENOTEMPTY`, `EROFS`, `EADDRINUSE`, `ECONNREFUSED`, `ECONNRESET`, `ETIMEDOUT`, `ENOTFOUND`, `EPIPE`, `EAI_AGAIN`, `ENETUNREACH`, `ERR_INVALID_ARG_TYPE`, `ERR_HTTP_HEADERS_SENT`, `ERR_ASSERTION`, `ERR_INVALID_CHAR`, `ERR_STREAM_WRITE_AFTER_END`, `ERR_UNKNOWN_FILE_EXTENSION`, `digital envelope routines::unsupported`, `NODE_MODULE_VERSION`, `JavaScript heap out of memory`, `maxBuffer length exceeded` |
| TLS / certificates | `SELF_SIGNED_CERT_IN_CHAIN`, `certificate has expired`, `self signed certificate` |
| HTTP, JSON & async | `Unexpected token < in JSON`, `Unexpected end of JSON input`, `socket hang up`, `CORS`, `status code 404` / `500`, `Cannot set headers after they are sent`, `write after end`, `Invalid character in header content`, `Cannot GET`, `Network Error`, `timeout of 2000ms exceeded`, `This operation was aborted`, `await is only valid in async functions` |
| Package managers | `npm ERR! 404` / `code E404`, `ERESOLVE`, `peerinvalid`, `Missing script`, `EBADENGINE` |
| TypeScript | `is not assignable to type`, `does not exist on type`, `Object is possibly 'null'` / `'undefined'`, `Cannot find name`, `TS1005` / `TS1003` / `TS1128` / `TS1002`, `No overload matches this call`, `Cannot find global type`, `is of type 'unknown'`, `Expression expected`, `cannot be applied to types`, `Cannot redeclare block-scoped variable`, `This expression is not callable`, `must be imported using a type-only import`, `allowImportingTsExtensions` |
| Libraries & frameworks | Mongoose (`buffering timed out`, `E11000`, `validation failed`, `Cast to ObjectId failed`), JWT (`jwt malformed`, `jwt expired`, `invalid signature`, `secretOrPrivateKey must have a value`), React (`Invalid hook call`, `Rendered more hooks than during the previous render`, `Objects are not valid as a React child`, `Too many re-renders`, `Each child in a list should have a unique "key" prop`, `Maximum update depth exceeded`, `Cannot update a component`, `Hydration failed`), Prisma (`Can't reach database server`), Postgres (`password authentication failed for user`), MySQL (`Access denied for user`), Vite (`Failed to resolve import`), webpack (`Can't resolve`) |

After editing `lib/database.json`, run `node scripts/extractlocals.ts` to refresh `locales/en.json` and `npm test` to check every entry.

---

## 🧠 System Architecture

ErrLens operates on a three-stage intelligent pipeline to turn confusion into clarity:

| Phase          | Component       | Description |
|---------------|----------------|-------------|
| Interception  | `auto.js`      | Hooks into the `uncaughtException` event via a preload script. |
| Matching      | `matcher.js`   | Searches `database.json` for the error phrases present in the input, most specific first. |
| Formatting    | `formatter.js` | Wraps the diagnosis in a clean, color-coded terminal interface. |

---

## 📁 Project Structure

```
errlens/
├── bin/index.ts           # CLI Entry point & Command routing
├── lib/
│   ├── matcher.ts         # Substring matching & locale lookup
│   ├── formatter.ts       # UI & Terminal styling
│   ├── themes.ts          # Color theme definitions & resolver
│   ├── stack-parser.ts    # Stack trace parsing & source snippets
│   ├── auto.ts            # Automation & Error interception
│   ├── injector.ts        # Runtime injection with theme support
│   └── database.json      # The "Knowledge Base" (Dictionary)
├── locales/               # Translations (en, hi, es, fr, de, zh, ja, pt)
├── scripts/
│   └── extractlocals.ts   # Regenerates locales/en.json from database.json
├── test/                  # node:test suites (unit + CLI integration)
├── dist/                  # Compiled JavaScript output (generated by npm run build)
├── tsconfig.json          # TypeScript config (type checking only)
├── tsconfig.build.json    # TypeScript config for the dist/ build
├── package.json           # Dependencies & Metadata
└── README.md              # Documentation
```

**Requirements:** Node.js `>=22.18.0`.

**TypeScript:** ErrLens is written in TypeScript. The source runs directly on Node's native type stripping (no build step needed for development or tests); `npm run build` compiles to `dist/`, which is what gets published to npm. `npm run typecheck` runs `tsc --noEmit`.

> **Running your own `.ts` files:** `errlens run app.ts` still works when a TypeScript runner (`tsx` or `ts-node`) is available; ErrLens does not bundle one.

---

## 🤝 Contributing

We are building the world's most comprehensive dictionary of JavaScript errors, and we need your help!

1. Fork the repository.  
2. Add a new error entry to `lib/database.json` (and run `node scripts/extractlocals.ts` to refresh `locales/en.json`).  
3. Run `npm run typecheck` and `npm test` (Node.js `>=22.18.0`, no build step needed).  
4. Submit a Pull Request.  

💡 **Tip:** Every error you add helps another developer save valuable time. Join the mission!

---

## 📝 License

Distributed under the MIT License. See `LICENSE` for more information.

---

<p align="center">
  Built with ❤️ by <b>BeyteFlow</b><br>
  <i>Making the terminal a friendlier place, one error at a time.</i>
</p>
