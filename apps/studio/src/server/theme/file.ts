import { isChoice, type Choice } from "../../shared/theme.js";
import { readWordFile, writeWordFile, type Setting, type WriteSteps } from "../settings/word-file.js";

// Story v3.1/007 (FR-016, FR-021): the file of the user's choice of theme. How it is read and written is `settings/word-file.ts`, which alone touches it.

export const THEME_FILE = "theme.json";
const THEME: Setting<Choice> = { file: THEME_FILE, key: "theme", is: isChoice };

export type ThemeFile =
  | { readonly status: "missing" }
  | { readonly status: "own"; readonly theme: Choice; readonly device: number; readonly inode: number }
  | { readonly status: "not-own" };

/** Looks at the setting. Never throws. */
export function readThemeFile(folder: string): ThemeFile {
  const found = readWordFile(folder, THEME);
  return found.status === "own" ? { status: "own", theme: found.word, device: found.device, inode: found.inode } : found;
}

/** Writes the choice. True when the file now holds it; false when it cannot be remembered, with what was there left as it was. Never throws. */
export const writeThemeFile = (folder: string, theme: Choice, steps: WriteSteps = {}): boolean => writeWordFile(folder, THEME, theme, steps);
