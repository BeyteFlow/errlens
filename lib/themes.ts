import type { ColorName, ModifierName } from "chalk";

type ChalkStyle = ColorName | ModifierName;

export interface Theme {
  label: string;
  border: ColorName;
  title: ColorName;
  id: ColorName;
  whatLabel: ColorName;
  whyLabel: ColorName;
  fixesLabel: ColorName;
  fixCheck: ColorName;
  exampleLabel: ColorName;
  exampleCode: ColorName;
  headerText: ColorName;
  successText: ColorName;
  errorText: ColorName;
  signalText: ColorName;
  rawText: ColorName;
  unknownText: ColorName;
  infoLabel: ColorName;
  asyncLabel: ColorName;
  protectionText: ChalkStyle;
}

const THEMES = {
  default: {
    label: "default",
    border: "cyan",
    title: "cyan",
    id: "cyan",
    whatLabel: "yellow",
    whyLabel: "magenta",
    fixesLabel: "green",
    fixCheck: "green",
    exampleLabel: "blue",
    exampleCode: "gray",
    headerText: "cyan",
    successText: "green",
    errorText: "red",
    signalText: "red",
    rawText: "gray",
    unknownText: "red",
    infoLabel: "cyan",
    asyncLabel: "magenta",
    protectionText: "dim",
  },
  minimal: {
    label: "minimal",
    border: "gray",
    title: "gray",
    id: "white",
    whatLabel: "white",
    whyLabel: "white",
    fixesLabel: "white",
    fixCheck: "white",
    exampleLabel: "white",
    exampleCode: "gray",
    headerText: "white",
    successText: "white",
    errorText: "white",
    signalText: "white",
    rawText: "gray",
    unknownText: "white",
    infoLabel: "white",
    asyncLabel: "white",
    protectionText: "gray",
  },
  "high-contrast": {
    label: "high-contrast",
    border: "white",
    title: "white",
    id: "whiteBright",
    whatLabel: "yellowBright",
    whyLabel: "magentaBright",
    fixesLabel: "greenBright",
    fixCheck: "greenBright",
    exampleLabel: "cyanBright",
    exampleCode: "white",
    headerText: "cyanBright",
    successText: "greenBright",
    errorText: "redBright",
    signalText: "redBright",
    rawText: "white",
    unknownText: "redBright",
    infoLabel: "cyanBright",
    asyncLabel: "magentaBright",
    protectionText: "white",
  },
  dracula: {
    label: "dracula",
    border: "magenta",
    title: "magenta",
    id: "cyan",
    whatLabel: "green",
    whyLabel: "red",
    fixesLabel: "yellow",
    fixCheck: "green",
    exampleLabel: "cyan",
    exampleCode: "gray",
    headerText: "magenta",
    successText: "green",
    errorText: "red",
    signalText: "red",
    rawText: "gray",
    unknownText: "red",
    infoLabel: "cyan",
    asyncLabel: "magenta",
    protectionText: "gray",
  },
  monokai: {
    label: "monokai",
    border: "yellow",
    title: "yellow",
    id: "cyan",
    whatLabel: "green",
    whyLabel: "magenta",
    fixesLabel: "cyan",
    fixCheck: "green",
    exampleLabel: "yellow",
    exampleCode: "gray",
    headerText: "yellow",
    successText: "green",
    errorText: "red",
    signalText: "red",
    rawText: "gray",
    unknownText: "red",
    infoLabel: "cyan",
    asyncLabel: "magenta",
    protectionText: "gray",
  },
} satisfies Record<string, Theme>;

export type ThemeName = keyof typeof THEMES;

const THEME_NAMES = Object.keys(THEMES) as ThemeName[];

export function resolveTheme(name?: unknown): Theme {
  if (typeof name !== "string") return THEMES.default;
  const normalized = name.toLowerCase();
  if (Object.prototype.hasOwnProperty.call(THEMES, normalized)) {
    return THEMES[normalized as ThemeName];
  }
  return THEMES.default;
}

export function isValidTheme(name?: unknown): boolean {
  if (!name) return true;
  return typeof name === "string" && THEME_NAMES.includes(name.toLowerCase() as ThemeName);
}

export { THEMES, THEME_NAMES };
