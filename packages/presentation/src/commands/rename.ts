import type { CommandId } from "@rdd-toolkit/agents/invocation";
import type { Draft } from "./composer.js";

// Story v3/010: the few words of the Rename Version pencil's draft, kept out of the package's public entries (nothing here is a contract for a consumer; the letter does it all). The text of a
// rename draft is `<source> to <name>`: the source is the pencil's version and is never typed, the name is what the user types after it.

/** The command of the Rename Version pencil. */
export const RENAME: CommandId = "rdd-rename-version";

/** What stands between the source and the name in the text. */
const RENAME_JOINT = " to ";

/** What the page may say about the name: it is empty. The command alone judges the name itself. */
export const RENAME_BLANK = "Type the new version name first";

/** The folder name of a version target, `v3` for `knowledge/ongoing/v3`. */
export const versionOf = (path: string | null): string => (path === null ? "" : path.slice(path.lastIndexOf("/") + 1));

/** The text a rename draft starts with: the source and the joint. */
export const renamePrefix = (version: string): string => `${version}${RENAME_JOINT}`;

/** The whole text of a rename draft for a name as typed. */
export const renameText = (draft: Draft, name: string): string => `${renamePrefix(versionOf(draft.target.path))}${name}`;

/** The part of a rename draft's text that the user typed: what follows `<source> to `. */
export function renameName(draft: Draft): string {
  const prefix = renamePrefix(versionOf(draft.target.path));
  return draft.text.startsWith(prefix) ? draft.text.slice(prefix.length) : "";
}
