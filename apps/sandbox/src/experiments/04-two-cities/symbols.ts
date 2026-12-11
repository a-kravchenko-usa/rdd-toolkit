// The SYMBOLIC CLASSIFIER of the two-cities world: a tiny, deterministic, optional layer that says which symbol an entry deserves.
//
// It is progressive enhancement and never a dependency. It looks only at an entry's id (its path), its name and whether it is a folder or a
// file: no document content, no parsing, no AI. If an entry matches a reserved RDD convention it gets a specialised symbol; otherwise it gets the
// generic one the world always had (folder: building, Markdown file: billboard, any other file: a small neutral marker). Nothing is ever
// omitted for being unknown, and if anything goes wrong while classifying, the answer is simply the generic symbol.
//
// Reserved conventions here are POSITIONS inside `knowledge/ongoing` (plus one inside `knowledge/fundamental`) and a few exact names, mock data only:
//
//   @ongoing/<v>                         a version folder (its name looks like v1, v2.1)       -> headquarters
//   @ongoing/<v>/<v>.md                  the version's hub document                           -> rocket (in development) or satellite (released)
//   @ongoing/<v>/ISSUES.md               the Issue registry                                   -> civic notice board with the open Issue count
//   @ongoing/<v>/RELEASE-BLOCKERS.md     the Release Blocker registry                         -> emergency warning beacon tower
//   @ongoing/<v>/stories                 the folder of Stories                                -> factory
//   @ongoing/<v>/stories/000-<name>      Story 000, the migration                             -> cargo terminal (not a construction Story)
//   @ongoing/<v>/stories/<NNN>-<name>    one Story                                            -> a skyscraper under construction
//   @ongoing/<v>/stories/<S>/<S>.md      a Story's own hub document                           -> control console
//   @ongoing/<v>/stories/<S>/01-spec.md  the specification                                    -> target monument
//   @ongoing/<v>/stories/<S>/02-plan.md  the plan                                             -> drafting station
//   @ongoing/<v>/stories/<S>/02b-sandbox-notes.md  the optional Sandbox's notes               -> glass laboratory
//   @ongoing/<v>/stories/<S>/03-tasks.md the task breakdown                                   -> construction checklist station
//   @ongoing/<v>/stories/<S>/03-implementation-log.md the implementation log                  -> construction journal
//   @ongoing/<v>/stories/<S>/04-reconcile.md  the reconciliation                              -> inspection certificate on a stand
//   @action/new-story/<v>, @action/new-version   mocked actions, not files or folders        -> ghost building (New Story), launchpad (New Version)
//   @ongoing/<v>/fixes                   temporary fix workspaces                             -> repair workshop
//   @ongoing/<v>/fixes/<problem>         one documented Fix workspace                         -> repair bay (a small service garage)
//   show-runners                         the reserved directory directly inside Fundamental   -> observation tower
//   @sign/<city>                         a city's entrance sign                               -> the entrance sign
//
// Everything else, including the rest of Fundamental, is generic.

export type SymbolKind =
  | "city-sign"
  | "version"
  | "version-hub"
  | "stories"
  | "story"
  | "migration"
  | "story-hub"
  | "spec-doc"
  | "plan-doc"
  | "sandbox-notes"
  | "tasks-doc"
  | "implementation-log"
  | "reconcile-doc"
  | "new-story"
  | "new-version"
  | "fixes"
  | "fix-workspace"
  | "show-runners"
  | "issues"
  | "blockers"
  | "markdown"
  | "file"
  | "folder";

export interface Classification {
  kind: SymbolKind;
  /** True when a reserved convention matched; false for the generic fallbacks. */
  reserved: boolean;
}

/** All the classifier needs to know about an entry. */
export interface EntryLike {
  id: string;
  name: string;
  kind: "folder" | "file";
}

const ONGOING = "@ongoing";
/** The reserved directory directly inside Fundamental (its id is just its name, Fundamental's root being empty). */
const SHOW_RUNNERS = "show-runners";
const VERSION_NAME = /^v\d+(\.\d+)*$/;
const STORY_NAME = /^\d{3}-/;
/** Story 000 is the migration of an existing project: a different kind of Story, with no five-stage progression. */
const MIGRATION_NAME = /^000-/;
const MARKDOWN = /\.md$/i;
/** The reserved documents inside a Story folder, by their exact names. */
const STORY_DOCUMENTS: Readonly<Record<string, SymbolKind>> = {
  "01-spec.md": "spec-doc",
  "02-plan.md": "plan-doc",
  "02b-sandbox-notes.md": "sandbox-notes",
  "03-tasks.md": "tasks-doc",
  "03-implementation-log.md": "implementation-log",
  "04-reconcile.md": "reconcile-doc",
};

const generic = (entry: EntryLike | null | undefined): Classification => {
  if (entry?.kind === "folder") return { kind: "folder", reserved: false };
  if (typeof entry?.name === "string" && MARKDOWN.test(entry.name)) return { kind: "markdown", reserved: false };
  return { kind: entry?.kind === "file" ? "file" : "folder", reserved: false };
};

const reserved = (kind: SymbolKind): Classification => ({ kind, reserved: true });

function classify(entry: EntryLike): Classification {
  if (entry.id.startsWith("@sign/")) return reserved("city-sign");
  if (entry.id.startsWith("@action/new-story/")) return reserved("new-story");
  if (entry.id === "@action/new-version") return reserved("new-version");
  const parts = entry.id.split("/");
  if (parts.length === 1 && parts[0] === SHOW_RUNNERS && entry.kind === "folder" && entry.name === SHOW_RUNNERS) return reserved("show-runners");
  if (parts[0] !== ONGOING) return generic(entry); // the rest of Fundamental, and anything unrecognised, is generic
  const below = parts.slice(1); // the path under knowledge/ongoing
  const version = below[0];
  if (version === undefined || !VERSION_NAME.test(version)) return generic(entry);

  if (entry.kind === "folder") {
    if (below.length === 1) return reserved("version");
    if (below.length === 2 && entry.name === "stories") return reserved("stories");
    if (below.length === 2 && entry.name === "fixes") return reserved("fixes");
    if (below.length === 3 && below[1] === "stories" && MIGRATION_NAME.test(entry.name)) return reserved("migration");
    if (below.length === 3 && below[1] === "stories" && STORY_NAME.test(entry.name)) return reserved("story");
    if (below.length === 3 && below[1] === "fixes") return reserved("fix-workspace");
    return generic(entry);
  }
  if (below.length === 2) {
    if (entry.name === `${version}.md`) return reserved("version-hub");
    if (entry.name === "ISSUES.md") return reserved("issues");
    if (entry.name === "RELEASE-BLOCKERS.md") return reserved("blockers");
  }
  if (below.length === 4 && below[1] === "stories" && STORY_NAME.test(below[2] ?? "") && !MIGRATION_NAME.test(below[2] ?? "")) {
    if (entry.name === `${below[2]}.md`) return reserved("story-hub");
    const document = Object.hasOwn(STORY_DOCUMENTS, entry.name) ? STORY_DOCUMENTS[entry.name] : undefined;
    if (document !== undefined) return reserved(document);
  }
  return generic(entry);
}

/**
 * Which symbol an entry gets. Total: it never throws and never returns nothing, so an unknown or malformed entry is just generic. A file's
 * generic symbol depends only on its extension (`.md` or not).
 */
export function classifyWorldEntry(entry: EntryLike | null | undefined): Classification {
  try {
    return entry === null || entry === undefined ? generic(entry) : classify(entry);
  } catch {
    return generic(entry);
  }
}

/** The text on a generic file marker: its extension, short, or nothing when it has none. */
export function extensionOf(name: string): string {
  const dot = name.lastIndexOf(".");
  return dot <= 0 || dot === name.length - 1 ? "" : name.slice(dot + 1, dot + 5).toLowerCase();
}
