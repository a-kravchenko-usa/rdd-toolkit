import type { CommandId } from "@rdd-toolkit/agents/invocation";
import type { Facts } from "../world/index.js";
import type { PartDifference } from "../world/superstory.js";
import { closureWords, countWords, differenceWords, superstoryAt, tableAgrees } from "../world/superstory.js";

// THE SUPERSTORY'S TWO COMMANDS (Story v3.1/005, FR-021; plan 4.4), as a pure function of its recorded facts. Like a Story's guidance it is about the board's own shortcuts and enforces nothing: a
// Superstory has no stage command, both of its commands are withheld in a version recorded Released, and the refresh of its table is suggested only while the table is said to be out of date.

/** Whether the board offers a command, or why not. */
export type SuperstoryAccess = { readonly kind: "offered" } | { readonly kind: "withheld"; readonly why: string };

export interface SuperstoryRow {
  readonly command: CommandId;
  readonly name: string;
  /** What the command does, in one line. */
  readonly what: string;
  readonly access: SuperstoryAccess;
  readonly suggested?: string;
}

export interface SuperstoryGuidance {
  /** The count and the closure, in words. */
  readonly summary: string;
  readonly rows: readonly SuperstoryRow[];
  readonly note: string;
}

const ROWS = [
  { command: "rdd-superstory", name: "Change this Superstory", what: "Its goal and order; add, approve, pause or remove a part." },
  { command: "rdd-sync-superstory", name: "Refresh the parts table", what: "Copies each part's status from the part's own hub." },
] as const;

/** `outOfDate` holds the differences that are shown now, which the world hands to the board: a difference that has not lasted is not one of them. */
export function superstoryGuidance(facts: Facts, path: string, outOfDate: readonly PartDifference[], unavailable: (command: CommandId) => string | undefined): SuperstoryGuidance {
  const superstory = superstoryAt(facts, path);
  const segments = path.split("/");
  const version = segments[2] ?? "the version";
  const status = facts.kind === "read" ? facts.versions[segments.slice(0, 3).join("/")]?.status : undefined;
  const released = status === "Released" ? `${version} is recorded Released` : undefined;
  const count = superstory === undefined ? undefined : countWords(superstory);
  const closure = superstory === undefined ? undefined : closureWords(superstory);
  const rows = ROWS.map((row): SuperstoryRow => {
    const why = unavailable(row.command) ?? released;
    const suggested = row.command === "rdd-sync-superstory" && why === undefined && outOfDate.length > 0 ? `${outOfDate.map(differenceWords).join("; ")}.` : undefined;
    return { ...row, access: why === undefined ? { kind: "offered" } : { kind: "withheld", why }, ...(suggested === undefined ? {} : { suggested }) };
  });
  // "nothing" is said only where everything was read and agrees, and not while a difference has only just begun
  const note =
    released ?? (outOfDate.length > 0 ? "The parts table is out of date."
    : count === undefined ? "The parts table cannot be read in full."
    : typeof status === "string" && tableAgrees(facts, path) ? "Nothing needs to be corrected."
    : "");
  return { summary: `${count ?? "parts: no information"}, ${closure ?? "closure: no information"}`, rows, note };
}
