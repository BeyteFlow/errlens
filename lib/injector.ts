import { findError } from "./matcher.ts";
import { formatError } from "./formatter.ts";
import { parseStackTrace } from "./stack-parser.ts";
import { resolveTheme } from "./themes.ts";
import chalk from "chalk";

const themeName = process.env.ERRLENS_THEME || "default";
const verbose = process.env.ERRLENS_VERBOSE === "1";
const theme = resolveTheme(themeName);

function safeStringify(value: unknown): string {
  try {
    if (value !== null && typeof value === "object") {
      const record = value as { stack?: string; message?: string };
      return record.stack || record.message || String(value);
    }
    return String(value ?? "unknown error");
  } catch {
    return "unknown error";
  }
}

process.on("uncaughtException", (err) => {
  const errStr = safeStringify(err);
  const { count, matches } = findError(errStr);
  const locations = parseStackTrace(errStr);

  if (count > 0) {
    console.log(
      chalk[theme.infoLabel].bold(
        `\n💡 ErrLens Runtime Analysis (${count} Issues Found):`
      )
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

process.on("unhandledRejection", (reason) => {
  const reasonStr = safeStringify(reason);
  const { count, matches } = findError(reasonStr);
  const locations = parseStackTrace(reasonStr);

  if (count > 0) {
    console.log(
      chalk[theme.asyncLabel].bold(
        `\n📡 ErrLens Async Error Detection:`
      )
    );
    matches.forEach((match) =>
      console.log(formatError(match, { theme: themeName, verbose, locations }))
    );
  } else {
    console.error(
      chalk[theme.errorText].bold("\n--- Unhandled Async Rejection ---")
    );
    console.error(reason);
  }
  process.exit(1);
});

console.log(chalk[theme.protectionText]("🔧 ErrLens Protection Enabled."));
