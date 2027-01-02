import database from "./database.json" with { type: "json" };
import fs from "node:fs";
import path from "node:path";
import Fuse from "fuse.js";

export interface ErrorEntry {
  name: string;
  match: string;
  explanation: string;
  why: string;
  fixes: string[];
  example: string;
}

export interface MatchedError extends ErrorEntry {
  matchedText: string;
  score?: number;
}

export interface FindResult {
  count: number;
  matches: MatchedError[];
}

type Locale = Record<string, string>;

const entries = database as ErrorEntry[];
const fuzzyThreshold = 0.2;
let fuzzyIndex: Fuse<ErrorEntry> | undefined;

// Collapse whitespace runs so line-wrapped or oddly spaced messages still match.
function normalizeSpace(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// Case-insensitive pattern that lets any whitespace run stand in for a space,
// so we can recover the exact matched text (with its original casing/spacing).
function phraseRegex(phrase: string): RegExp {
  const parts = phrase.trim().split(/\s+/).map(escapeRegExp);
  return new RegExp(parts.join("\\s+"), "iu");
}

// Loading the locale file
function loadLocale(lang: unknown = "en"): Locale {
  const localesDir = path.resolve(import.meta.dirname, "../locales");
  const normalizedLang =
    typeof lang === "string" && /^[a-zA-Z0-9_-]+$/.test(lang)
      ? lang
      : "en";
  const filepath = path.resolve(localesDir, `${normalizedLang}.json`);
  const fallback = path.resolve(localesDir, "en.json");
  const relativeToLocales = path.relative(localesDir, filepath);
  const safeFilepath =
    !relativeToLocales.startsWith("..") && !path.isAbsolute(relativeToLocales)
      ? filepath
      : fallback;

  try {
    return JSON.parse(fs.readFileSync(safeFilepath, "utf8")) as Locale;
  } catch (primaryError) {
    try {
      return JSON.parse(fs.readFileSync(fallback, "utf8")) as Locale;
    } catch (fallbackError) {
      const primaryMessage =
        primaryError instanceof Error ? primaryError.message : String(primaryError);
      const fallbackMessage =
        fallbackError instanceof Error ? fallbackError.message : String(fallbackError);
      throw new Error(
        `Failed to load locale "${normalizedLang}" at "${safeFilepath}" and fallback "${fallback}". Primary error: ${primaryMessage}. Fallback error: ${fallbackMessage}`
      );
    }
  }
}

// Translate every entry using the loaded locale
function translateEntry(entry: ErrorEntry, locale: Locale): ErrorEntry {
  const key = entry.match;
  return {
    ...entry,
    explanation: locale[`${key}__explanation`] || entry.explanation,
    why: locale[`${key}__why`] || entry.why,
    fixes: (Array.isArray(entry.fixes) ? entry.fixes : []).map(
      (fix, i) => locale[`${key}__fix_${i}`] || fix
    ),
  };
}

function findFuzzyMatches(text: string, locale: Locale): MatchedError[] {
  // Search the diagnostic without the error class, parenthetical details or stack.
  const message = /^[ \t]*\w*Error:\s*(.+)/im.exec(text)?.[1] ?? text;
  const matchedText = message.split(" (", 1)[0].trim();
  const query = normalizeSpace(matchedText);
  // Avoid generic fragments and running a fuzzy search over an entire log.
  if (query.length < 8 || query.length > 128) return [];

  fuzzyIndex ??= new Fuse(entries, {
    keys: ["match"],
    includeScore: true,
    ignoreLocation: true,
    ignoreFieldNorm: true,
    threshold: fuzzyThreshold,
  });

  const matches: MatchedError[] = [];
  for (const { item, score } of fuzzyIndex.search(query)) {
    // Fuse scores long queries in chunks and can match very short substrings.
    if (score === undefined || score > fuzzyThreshold) continue;
    if (query.length * 2 <= item.match.length) continue;
    if (matches.some((m) => m.name === item.name)) continue;
    matches.push({ ...translateEntry(item, locale), matchedText, score });
    if (matches.length === 3) break;
  }
  return matches;
}

function findError(input: unknown, lang: unknown = "en"): FindResult {
  if (!input) return { count: 0, matches: [] };

  const text = typeof input === "string" ? input : String(input);

  // 1. Normalize the input (lowercase and collapse extra whitespace)
  const lowerInput = normalizeSpace(text.toLowerCase());

  const locale = loadLocale(lang);

  // 2. Filter the database
  const foundMatches = entries.filter((entry) => {
    const matchPhrase = normalizeSpace(entry.match.toLowerCase());

    // STRICT CHECK: The phrase must exist in the error log (whitespace-insensitive)
    return lowerInput.includes(matchPhrase);
  });

  if (foundMatches.length === 0) {
    const matches = findFuzzyMatches(text, locale);
    return { count: matches.length, matches };
  }

  // 3. SPECIFICITY SORTING (The Secret Sauce)
  // If we find "Cannot read properties of undefined" AND "TypeError",
  // we want the longer, more specific one to show up first.
  foundMatches.sort((a, b) => b.match.length - a.match.length);

  // 4. DEDUPLICATION
  // Ensure we don't show the same category twice
  const uniqueMatches: MatchedError[] = [];
  const seenNames = new Set<string>();

  for (const match of foundMatches) {
    if (!seenNames.has(match.name)) {
      const translated = translateEntry(match, locale);

      // Extract the exact case-preserved substring from the input
      const found = phraseRegex(match.match).exec(text);
      const matchedText = found ? found[0] : match.match;

      uniqueMatches.push({ ...translated, matchedText });
      seenNames.add(match.name);
    }
  }

  return {
    count: uniqueMatches.length,
    matches: uniqueMatches,
  };
}

export { findError, loadLocale };
