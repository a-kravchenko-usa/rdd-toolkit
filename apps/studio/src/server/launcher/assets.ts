import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { BUILTIN_ICONS, DEFAULT_ICON } from "../../shared/launcher.js";
import type { IconChoice } from "../../shared/launcher.js";

// Story v2.2/005 (FR-005): the built-in icons, files of the installed Toolkit found from this module's own place, and the launch entry a launcher runs.

const FOLDER = fileURLToPath(new URL("../../launcher-assets/", import.meta.url));
export const LAUNCH_ENTRY = fileURLToPath(new URL("../../launch/entry.js", import.meta.url));

/** The PNG of a built-in choice, or `undefined` for one the Toolkit does not ship. */
export function builtinIcon(choice: IconChoice): Buffer | undefined {
  if (choice.kind === "upload") return undefined;
  const id = choice.kind === "default" ? DEFAULT_ICON : choice.id;
  return (BUILTIN_ICONS as readonly string[]).includes(id) ? readFileSync(path.join(FOLDER, `${id}.png`)) : undefined;
}
