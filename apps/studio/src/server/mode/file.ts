import { isMode, type Mode } from "../../shared/mode.js";
import { readWordFile, writeWordFile, type Setting, type WordFile, type WriteSteps } from "../settings/word-file.js";

// Story v3.2/002 (plan 5.1; FR-059): the file of the user's choice of presentation, beside the theme's. How it is read and written is `settings/word-file.ts`, which alone touches it.

export const MODE_FILE = "mode.json";
const MODE: Setting<Mode> = { file: MODE_FILE, key: "mode", is: isMode };

/** Looks at the setting. Never throws. */
export const readModeFile = (folder: string): WordFile<Mode> => readWordFile(folder, MODE);

/** Writes the choice. True when the file now holds it; false when it cannot be remembered, with what was there left as it was. Never throws. */
export const writeModeFile = (folder: string, mode: Mode, steps: WriteSteps = {}): boolean => writeWordFile(folder, MODE, mode, steps);
