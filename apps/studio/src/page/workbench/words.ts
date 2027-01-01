// The Workbench's own sentences (Story v3.2/002, FR-012). None names anything of the world.
import type { VersionsNow } from "@rdd-toolkit/presentation/workbench";

export const EMPTY_DOCUMENT = "Documents open from Knowledge: choose a document.";
/** What the pin says here, where a kept document stays beside the next one. */
export const PINNED = "Pinned: the next document opens in its place. Press to keep this one open";
/** How to leave a terminal with the keyboard (the world's sentence, `FOCUS_ESCAPE_HELP`, names its cloud). */
export const LEAVE_TERMINAL = "In a terminal, Tab goes to the program. Press Control+Shift+Escape to move the focus to its close button.";
export const NO_TERMINAL = "No terminal is open.";
export const ALL_MINIMIZED = "All terminals are minimized. They keep running.";
/** What takes the tree's place for a while, by the names of its keys. */
export const SEARCH = "Search knowledge";
export const CHANGES = "Uncommitted changes";
export const SESSIONS = "Agent sessions";
export const ONLY_READS = "As Git reports them. Studio never commits, stages or pushes.";
export const NO_DIFFERENCE = "Choose a changed file to see its difference.";
/** The key of a launcher that is in place; every other state has today's words. */
export const LAUNCHER = "Launcher";
/** An action was pressed while another command is written: that one has the focus. */
export const ANOTHER_COMMAND = "Another command is still open. Send or cancel it first.";
/** A window was to change places with one that is not there. */
export const NO_NEIGHBOR = "The windows are tiled here: this one has no neighbor to change places with on that side.";
export const TREE_FAILED = "The project's knowledge could not be shown. Documents and terminals go on working.";
export const OUTDATED = "Possibly out of date";

type VersionRef = VersionsNow["development"][number];

/** What the top line says of the project's versions: the versions, which can be gone to, what they are, and the fuller words: nothing of a side that has nothing. */
export function versionWords({ development, latest }: VersionsNow): ReadonlyArray<{ readonly versions: readonly VersionRef[]; readonly text: string; readonly title: string }> {
  return [
    ...(development.length === 0 ? [] : [{ versions: development, text: "in development", title: "Recorded as In Development" }]),
    ...(latest.kind === "none" ? []
    : latest.kind === "undetermined" ? [{ versions: [], text: "latest release unknown", title: "The latest release cannot be determined: no released version has a readable date" }]
    : [{ versions: latest.versions, text: "latest release", title: `Released on ${latest.date} (recorded)${latest.incomplete ? ". Some release dates cannot be read, so there may be a later one" : ""}` }]),
  ];
}
