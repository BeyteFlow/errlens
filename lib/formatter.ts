import chalk from "chalk";
import boxen from "boxen";
import { resolveTheme } from "./themes.ts";
import type { Theme } from "./themes.ts";
import { sourceSnippet, isInternalFrame } from "./stack-parser.ts";
import type { SourceSnippet, StackFrame } from "./stack-parser.ts";
import type { MatchedError } from "./matcher.ts";

export interface FormatOptions {
  theme?: string;
  verbose?: boolean;
  locations?: StackFrame[];
  context?: boolean;
}

function formatLocation(location: StackFrame): string {
  if (location.raw) return location.raw;
  const fn = location.function ? `${location.function} (` : "";
  const close = location.function ? ")" : "";
  return `${fn}${location.file}:${location.line}:${location.column}${close}`;
}

function formatSnippet(snippet: SourceSnippet | null, theme: Theme): string | null {
  if (!snippet) return null;

  const lines = snippet.lines
    .map((line) => {
      const gutter = line.isErrorLine
        ? chalk[theme.signalText].bold(`${line.number} >`)
        : chalk[theme.exampleCode](`${line.number}  `);
      const code = line.isErrorLine
        ? chalk[theme.errorText](line.text)
        : chalk[theme.exampleCode](line.text);
      return `${gutter} ${code}`;
    })
    .join("\n");

  return `${chalk[theme.infoLabel].bold("📍 CONTEXT:")} ${chalk[theme.exampleCode](
    snippet.file
  )}:${snippet.line}\n${lines}`;
}

function formatError(error: MatchedError, options: FormatOptions = {}): string {
  const theme = resolveTheme(options.theme);
  const verbose = Boolean(options.verbose);
  const locations = Array.isArray(options.locations) ? options.locations : [];

  const fixList = error.fixes
    .map((f) => chalk[theme.fixCheck](`  ✔ ${f}`))
    .join("\n");

  const explanationBlock = `
${chalk[theme.whatLabel].bold("🔍 WHAT:")} ${error.explanation}`;

  const whyBlock = `
${chalk[theme.whyLabel].bold("💥 WHY:")} ${error.why}`;

  const fixesBlock = `
${chalk[theme.fixesLabel].bold("✅ FIXES:")}
${fixList}`;

  const exampleBlock = `
${chalk[theme.exampleLabel].bold("📘 EXAMPLE:")}
${chalk[theme.exampleCode](error.example)}`;

  let content = `
${chalk[theme.id].bold("ID:")} ${error.name}
${explanationBlock}
${whyBlock}
${fixesBlock}
${exampleBlock}`;

  if (verbose) {
    const matchBlock = `
${chalk[theme.id].bold("🔎 MATCH:")} ${chalk[theme.exampleCode](error.matchedText || error.match)}`;

    const metaBlock = `
${chalk[theme.id].bold("📏 LENGTH:")} ${(error.matchedText || error.match).length} chars
${chalk[theme.id].bold("🏷️  KEY:")} ${error.match}`;

    content += matchBlock + metaBlock;
  }

  if (locations.length > 0) {
    // An unresolved application frame still precedes later, parsed frames.
    // Show the original frame, not a later location presented as the crash.
    const appFrames = locations.filter((l) => l.raw || !isInternalFrame(l.file));
    const frame = appFrames[0] || locations[0];

    const label = frame.raw ? "📍 LOCATION (ambiguous):" : "📍 LOCATION:";
    const locationBlock = `
${chalk[theme.infoLabel].bold(label)} ${chalk[theme.exampleCode](
      formatLocation(frame)
    )}`;
    content += locationBlock;

    if (options.context && !frame.raw) {
      const snippet = sourceSnippet(frame.file, frame.line, 2);
      const snippetBlock = formatSnippet(snippet, theme);
      if (snippetBlock) {
        content += `\n${snippetBlock}`;
      }
    }
  }

  return boxen(content, {
    padding: 1,
    margin: { top: 1, bottom: 1 },
    borderStyle: "round",
    borderColor: theme.border,
    title: chalk[theme.title].bold("🔍 ErrLens Analysis"),
    titleAlignment: "left",
    width: 80,
  });
}

export { formatError };
