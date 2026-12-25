// Story v2/010 (plan §2.4, PD-6): the SHAPES of a command's target, in one pure module that the page's recognition and the server's
// re-check both import, so that neither keeps a copy. It reads nothing: whether a path of a right shape is there is each side's own
// question.

/** The one directory Ongoing is drawn from. */
export const ONGOING_SEGMENTS = ["knowledge", "ongoing"] as const;
export const STORIES_FOLDER = "stories";
/** `<NNN>-<name>`, three digits other than 000 (Story v2/009, SD-4). */
export const STORY_FOLDER_NAME = /^(?!000)\d{3}-.+$/;

export type TargetKind = "story" | "superstory" | "stories" | "version" | "none";
/** The kind of a `stories/` folder, where a New Story is started. */
export const STORIES_LEVEL = "stories" satisfies TargetKind;

/** Text that cannot name one folder: empty, `.`, `..`, a separator or a control character. */
// eslint-disable-next-line no-control-regex
const NOT_A_NAME = /^$|^\.\.?$|[\\\u0000-\u001f\u007f]/;

/** Where a Story's own folders begin in a path: after `knowledge/ongoing/<v>/stories`. */
const FIRST_NUMBERED = 4;

/** Whether every one of these names is a numbered folder's. */
const allNumbered = (names: readonly string[]): boolean => names.every((name) => STORY_FOLDER_NAME.test(name));

/**
 * The segments of a Story's or a Superstory's folder (`knowledge/ongoing/<v>/stories/<NNN>-<name>`, or numbered folders within it at any depth: Story v3.1/005), of a `stories/` folder
 * (`knowledge/ongoing/<v>/stories`) or of a version's folder (`knowledge/ongoing/<v>`), or `undefined` when the path does not have that shape. A path alone cannot say whether a numbered folder
 * is a Story or a Superstory: its kind always travels with it and is checked against the records.
 */
export function targetSegments(kind: "story" | "superstory" | "stories" | "version", path: string): readonly string[] | undefined {
  const segments = path.split("/");
  const numbered = kind === "story" || kind === "superstory";
  if (numbered ? segments.length <= FIRST_NUMBERED : segments.length !== (kind === "stories" ? FIRST_NUMBERED : FIRST_NUMBERED - 1)) return undefined;
  if (segments.some((segment) => NOT_A_NAME.test(segment)) || segments[0] !== ONGOING_SEGMENTS[0] || segments[1] !== ONGOING_SEGMENTS[1]) return undefined;
  if (kind !== "version" && segments[3] !== STORIES_FOLDER) return undefined;
  return allNumbered(segments.slice(FIRST_NUMBERED)) ? segments : undefined;
}

/** Whether a Story's path lies in a Superstory: its folder is not directly in `stories/`. */
export const isNestedPath = (path: string): boolean => path.split("/").length > FIRST_NUMBERED + 1;

/** Whether a file at this path stands in a Story's or a Superstory's own folder: every folder between `stories/` and it is a numbered one, at any depth (Story v3.1/005, FR-029). */
export function isStoryFile(path: string): boolean {
  const segments = path.split("/");
  return segments.length > FIRST_NUMBERED + 1 && targetSegments("story", segments.slice(0, -1).join("/")) !== undefined;
}

/**
 * What a command is about, in words (Story v3.1/005, FR-028), or `undefined` for a path of no known shape: the one place that names a target, so that a nested Story is told apart from an ordinary
 * one with the same number, and a Superstory from both. `kind` left out, the path's shape alone decides, and a numbered folder is a Story.
 */
export function targetWords(command: string, path: string, kind?: TargetKind): string | undefined {
  const version = targetSegments("version", path)?.at(-1);
  if (version !== undefined) return `Version ${version}`;
  if (targetSegments("stories", path) !== undefined) return command === "rdd-superstory" ? "New Superstory" : "New Story";
  const numbers = targetSegments("story", path)?.slice(FIRST_NUMBERED).map((name) => name.slice(0, 3)).join("/");
  if (numbers === undefined) return undefined;
  if (kind !== "superstory") return `Story ${numbers}`;
  return command === "rdd-specify" ? `New Story in Superstory ${numbers}` : `Superstory ${numbers}`;
}

/**
 * The version's path that a command's letter carries in its text (Story v3.1.1/004), so that the command names its version, or `undefined` for a letter that carries none. The page writes it and the
 * server refuses a text that is nothing else, both by this one rule. A release and a rename carry the version's name instead: that is another text, and theirs.
 */
export function carriedVersion(command: string, kind: TargetKind, path: string | null): string | undefined {
  const carries = kind === "version" ? command === "rdd-fix" : kind === "stories" && (command === "rdd-specify" || command === "rdd-superstory");
  return carries && path !== null ? versionOfPath(path) : undefined;
}

/** The version folder a path is, or stands beneath (Story v2/011), or `undefined` for a path that is neither. It does not ask whether the folder is a version. */
export function versionOfPath(path: string): string | undefined {
  const segments = path.split("/");
  if (segments.length < 3 || segments.some((segment) => NOT_A_NAME.test(segment))) return undefined;
  if (segments[0] !== ONGOING_SEGMENTS[0] || segments[1] !== ONGOING_SEGMENTS[1]) return undefined;
  return segments.slice(0, 3).join("/");
}
