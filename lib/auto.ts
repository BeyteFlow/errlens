import { findError } from "./matcher.ts";
import { formatError } from "./formatter.ts";
import { parseStackTrace } from "./stack-parser.ts";
import { resolveTheme } from "./themes.ts";
import chalk from "chalk";

const themeName = process.env.ERRLENS_THEME || "default";
const verbose = process.env.ERRLENS_VERBOSE === "1";
const theme = resolveTheme(themeName);

function safeStringify(err: unknown): string {
  try {
    if (err !== null && typeof err === "object") {
      const value = err as { stack?: string; message?: string };
      return value.stack || value.message || String(err);
    }
    return String(err ?? "unknown error");
  } catch {
    return "unknown error";
  }
}

process.on("uncaughtException", (err) => {
  const msg = safeStringify(err);
  const { count, matches } = findError(msg);
  const locations = parseStackTrace(msg);

  if (count > 0) {
    console.log(
      chalk[theme.infoLabel](`\n💡 ErrLens detected ${count} issue(s):`)
    );
    matches.forEach((match) =>
      console.log(formatError(match, { theme: themeName, verbose, locations }))
    );
  } else {
    console.error(chalk[theme.errorText].bold("\n--- Raw System Error ---"));
    console.error(err);
  }
  process.exit(1);
});
