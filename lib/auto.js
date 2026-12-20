import { findError } from "./matcher.js";
import { formatError } from "./formatter.js";
import { resolveTheme } from "./themes.js";
import chalk from "chalk";

const themeName = process.env.ERRLENS_THEME || "default";
const verbose = process.env.ERRLENS_VERBOSE === "1";
const theme = resolveTheme(themeName);

function safeStringify(err) {
  try {
    if (err !== null && typeof err === "object") {
      return err.stack || err.message || String(err);
    }
    return String(err ?? "unknown error");
  } catch {
    return "unknown error";
  }
}

process.on("uncaughtException", (err) => {
  const msg = safeStringify(err);
  const { count, matches } = findError(msg);

  if (count > 0) {
    console.log(
      chalk[theme.infoLabel](`\n💡 ErrLens detected ${count} issue(s):`)
    );
    matches.forEach((match) =>
      console.log(formatError(match, { theme: themeName, verbose }))
    );
  } else {
    console.error(chalk[theme.errorText].bold("\n--- Raw System Error ---"));
    console.error(err);
  }
  process.exit(1);
});
