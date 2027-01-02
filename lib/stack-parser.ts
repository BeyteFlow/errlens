import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export interface StackFrame {
  function: string | null;
  file: string;
  line: number;
  column: number;
  // Present when the function/location boundary cannot be determined safely.
  raw?: string;
}

export interface SnippetLine {
  number: number;
  text: string;
  isErrorLine: boolean;
}

export interface SourceSnippet {
  file: string;
  line: number;
  start: number;
  end: number;
  lines: SnippetLine[];
}

// Matches Node-style stack trace lines:
//   at Object.<anonymous> (/path/to/file.js:10:5)
//   at Module._compile (node:internal/modules/cjs/loader:1256:14)
//   at /path/to/file.js:10:5
//   at file:///path/to/file.js:10:5
//   at async Function.run (/path/to/file.js:12:3)
//
// Parsed manually instead of with a single regex: the original pattern
// (^\s*at\s+(?:async\s+)?(.+)$) has overlapping whitespace quantifiers, which
// is polynomial on hostile input (CodeQL js/polynomial-redos).
const LEADING_WHITESPACE_RE = /^\s+/;

function parseStackLine(line: string): StackFrame | null {
  // Strip the leading indentation.
  let rest = line.replace(LEADING_WHITESPACE_RE, "");
  // A frame must start with "at" followed by at least one whitespace char.
  if (!rest.startsWith("at") || !LEADING_WHITESPACE_RE.test(rest.slice(2))) {
    return null;
  }
  rest = rest.slice(2).replace(LEADING_WHITESPACE_RE, "");

  const rawFrame = rest.trim();

  // Optional "async " prefix (only when "async" is a whole word).
  if (rest.startsWith("async") && LEADING_WHITESPACE_RE.test(rest.slice(5))) {
    rest = rest.slice(5).replace(LEADING_WHITESPACE_RE, "");
  }
  if (!rest) return null;

  const frame = parseFrame(rest);
  return frame?.raw ? { ...frame, raw: rawFrame } : frame;
}

function parseFrame(text: string): StackFrame | null {
  let rest = String(text).trim();
  const original = rest;
  let fnName: string | null = null;

  // Function frames wrap the location in parentheses: fn (loc). Real Node
  // paths may contain even unbalanced parentheses, and computed function
  // names can have their own path-like groups (e.g. foo (/bar) (/app.js:1:2)).
  if (rest.endsWith(")")) {
    let separator = rest.indexOf(" (");
    let locationSeparator = -1;
    while (separator > 0) {
      const candidate = rest.slice(separator + 2).trimStart();
      if (
        path.posix.isAbsolute(candidate) ||
        path.win32.isAbsolute(candidate) ||
        candidate.startsWith("file://") ||
        candidate.startsWith("node:")
      ) {
        if (locationSeparator > 0) {
          // Both top-level separators plausibly start an absolute location.
          // E.g. "X (/A) (/B)/rest.cjs:1:2)" can mean a path containing
          // ") (/" or a computed function label "X (/A)". Even a balanced
          // final group doesn't prove the earlier text isn't part of a path.
          // Preserve the unsplit frame and known coordinates, never guess
          // a file or consult the local filesystem to choose between them.
          const suffix = rest.slice(0, -1).trimEnd().match(/:(\d+):(\d+)$/);
          if (!suffix) return null;
          return {
            function: null,
            file: "",
            line: Number(suffix[1]),
            column: Number(suffix[2]),
            raw: rest,
          };
        }
        locationSeparator = separator;
      }

      // Skip completed label groups before a later wrapper; do not treat
      // nested parentheses inside a location as another separator.
      let depth = 1;
      let end = separator + 2;
      for (; end < rest.length && depth > 0; end++) {
        if (rest[end] === "(") depth++;
        else if (rest[end] === ")") depth--;
      }
      if (
        locationSeparator > 0 &&
        separator > locationSeparator &&
        end === rest.length
      ) {
        // The final wrapper, even with an unclosed parenthesis,
        // may instead be a relative, eval, or bundler
        // location following a path-like function label. Both readings are
        // possible, so retain the original frame without guessing.
        const trailing = rest.slice(separator + 2, -1).trim();
        const suffix = trailing.match(/:(\d+):(\d+)$/);
        if (suffix && trailing.slice(0, suffix.index).trim()) {
          return {
            function: null,
            file: "",
            line: Number(suffix[1]),
            column: Number(suffix[2]),
            raw: rest,
          };
        }
      }
      if (depth !== 0 || end === rest.length) break;

      const next = rest.indexOf(" (", end);
      // A slash between groups suggests a continued path after an unmatched
      // closing parenthesis, not a function label. Keep that path opaque.
      if (next < 0 || /[\\/]/.test(rest.slice(end, next))) break;
      separator = next;
    }

    if (locationSeparator > 0) {
      fnName = rest.slice(0, locationSeparator).trim();
      rest = rest.slice(locationSeparator + 2, -1).trim();
    } else {
      // Retain balanced-wrapper parsing for other formats, including relative
      // paths and function labels containing parentheses.
      let depth = 0;
      for (let i = rest.length - 1; i >= 0; i--) {
        const ch = rest[i];
        if (ch === ")") depth++;
        else if (ch === "(") {
          depth--;
          if (depth === 0) {
            fnName = rest.slice(0, i).trim();
            rest = rest.slice(i + 1, -1).trim();
            break;
          }
        }
      }
    }
  }

  // Greedy match so Windows drive letters (C:\...) and node:internal paths
  // are captured correctly while still isolating the trailing :line:col.
  const locMatch = rest.match(/^(.+):(\d+):(\d+)$/);
  if (!locMatch) return null;

  const file = locMatch[1];
  if (
    fnName &&
    (fnName.includes(" (internal/") || fnName.includes(" (<")) &&
    (file.startsWith("node:") || file.startsWith("internal/") || file.startsWith("<"))
  ) {
    // An internal-looking label may hide an application location after it.
    let next = file.indexOf(" (");
    while (next >= 0) {
      let start = next + 2;
      while (start < file.length && /\s/.test(file[start])) start++;
      if (
        !file.startsWith("node:", start) &&
        !file.startsWith("internal/", start) &&
        !file.startsWith("<", start)
      ) {
        return {
          function: null,
          file: "",
          line: Number(locMatch[2]),
          column: Number(locMatch[3]),
          raw: original,
        };
      }
      next = file.indexOf(" (", next + 2);
    }
  }

  return {
    function: fnName || null,
    file,
    line: Number(locMatch[2]),
    column: Number(locMatch[3]),
  };
}

function parseStackTrace(errorString: unknown): StackFrame[] {
  if (!errorString) return [];
  const input =
    typeof errorString === "string" ? errorString : String(errorString);

  const frames: StackFrame[] = [];
  for (const line of input.split(/\r?\n/)) {
    const frame = parseStackLine(line);
    if (frame) frames.push(frame);
  }
  return frames;
}

// Classify ambiguous frames without choosing a file or changing serialized output.
function isInternalLocation(location: StackFrame): boolean {
  if (!location.raw) return isInternalFrame(location.file);

  const raw = location.raw;
  let separator = raw.indexOf(" (");
  let candidates = 0;
  while (separator > 0) {
    let start = separator + 2;
    while (start < raw.length && /\s/.test(raw[start])) start++;

    if (
      raw.startsWith("node:", start) ||
      raw.startsWith("internal/", start) ||
      raw.startsWith("<", start)
    ) {
      candidates++;
    } else if (candidates > 0) {
      // Another possible location, including a relative path, may belong to
      // the application. Keep the ambiguous frame rather than hiding it.
      return false;
    } else if (
      raw[start] === "/" ||
      raw[start] === "\\" ||
      path.win32.isAbsolute(raw.slice(start, start + 3)) ||
      raw.startsWith("file://", start)
    ) {
      return false;
    }

    let depth = 1;
    let end = separator + 2;
    for (; end < raw.length && depth > 0; end++) {
      if (raw[end] === "(") depth++;
      else if (raw[end] === ")") depth--;
    }
    // An unclosed group can hide a later application location. Do not
    // classify that frame as entirely internal.
    if (depth !== 0) return false;
    if (end === raw.length) break;
    separator = raw.indexOf(" (", end);
  }
  if (candidates < 2) return false;

  // Parentheses in a path can make an unclosed label group appear balanced.
  // Check nested separators as well rather than hiding a possible application frame.
  let foundInternal = false;
  let next = raw.indexOf(" (");
  while (next > 0) {
    let start = next + 2;
    while (start < raw.length && /\s/.test(raw[start])) start++;
    if (
      raw.startsWith("node:", start) ||
      raw.startsWith("internal/", start) ||
      raw.startsWith("<", start)
    ) {
      foundInternal = true;
    } else if (foundInternal) {
      return false;
    }
    next = raw.indexOf(" (", next + 2);
  }
  return true;
}

function isInternalFrame(file: string): boolean {
  return (
    file.startsWith("node:") ||
    file.startsWith("internal/") ||
    file.startsWith("<") ||
    file === ""
  );
}

// Files larger than this are skipped to avoid reading huge sources into memory.
const MAX_SNIPPET_SIZE = 256 * 1024; // 256 KiB

// Resolve a stack-derived path (which may be attacker-controlled) and confine
// it to the current working directory. Returns a canonical absolute path or
// null when the target is not safe to read.
function resolveSafePath(filepath: string): string | null {
  let file = filepath;
  if (file.startsWith("file://")) {
    try {
      file = fileURLToPath(file);
    } catch {
      return null;
    }
  }

  const root = path.resolve(process.cwd());
  const resolved = path.resolve(file);

  // Reject paths that escape the approved source root.
  if (resolved !== root && !resolved.startsWith(root + path.sep)) {
    return null;
  }

  // Resolve symlinks and reject escapes through them.
  let real: string;
  let realRoot: string;
  try {
    real = fs.realpathSync(resolved);
    realRoot = fs.realpathSync(root);
  } catch {
    return null;
  }
  if (real !== realRoot && !real.startsWith(realRoot + path.sep)) {
    return null;
  }

  // Reject non-regular files (directories, devices, sockets, etc.).
  let stat: fs.Stats;
  try {
    stat = fs.statSync(real);
  } catch {
    return null;
  }
  if (!stat.isFile() || stat.size > MAX_SNIPPET_SIZE) return null;

  return real;
}

function sourceSnippet(
  filepath: string | null | undefined,
  line: number,
  radius = 2
): SourceSnippet | null {
  if (!filepath || typeof line !== "number" || line < 1) return null;
  if (typeof filepath !== "string" || isInternalFrame(filepath)) return null;

  const file = resolveSafePath(filepath);
  if (!file) return null;

  let content: string;
  try {
    content = fs.readFileSync(file, "utf8");
  } catch {
    return null;
  }

  const lines = content.split(/\r?\n/);
  if (line > lines.length) return null;

  const start = Math.max(1, line - radius);
  const end = Math.min(lines.length, line + radius);

  return {
    file,
    line,
    start,
    end,
    lines: lines.slice(start - 1, end).map((text, i) => ({
      number: start + i,
      text,
      isErrorLine: start + i === line,
    })),
  };
}

export {
  parseStackTrace,
  parseFrame,
  sourceSnippet,
  isInternalFrame,
  isInternalLocation,
};
