// Story v2/010 (plan §2.4, PD-6): the SHAPES of a command's target, in one pure module that the page's recognition and the server's
// re-check both import, so that neither keeps a copy. It reads nothing: whether a path of a right shape is there is each side's own
// question.

/** The one directory Ongoing is drawn from. */
export const ONGOING_SEGMENTS = ["knowledge", "ongoing"] as const;
export const STORIES_FOLDER = "stories";
/** `<NNN>-<name>`, three digits other than 000 (Story v2/009, SD-4). */
export const STORY_FOLDER_NAME = /^(?!000)\d{3}-.+$/;

export type TargetKind = "story" | "stories" | "none";
/** The kind of a `stories/` folder, where a New Story is started. */
export const STORIES_LEVEL = "stories" satisfies TargetKind;

/** Text that cannot name one folder: empty, `.`, `..`, a separator or a control character. */
// eslint-disable-next-line no-control-regex
const NOT_A_NAME = /^$|^\.\.?$|[\\\u0000-\u001f\u007f]/;

/**
 * The segments of a Story's folder (`knowledge/ongoing/<v>/stories/<NNN>-<name>`) or of a `stories/` folder
 * (`knowledge/ongoing/<v>/stories`), or `undefined` when the path does not have that shape.
 */
export function targetSegments(kind: "story" | "stories", path: string): readonly string[] | undefined {
  const segments = path.split("/");
  if (segments.length !== (kind === "story" ? 5 : 4) || segments.some((segment) => NOT_A_NAME.test(segment))) return undefined;
  if (segments[0] !== ONGOING_SEGMENTS[0] || segments[1] !== ONGOING_SEGMENTS[1] || segments[3] !== STORIES_FOLDER) return undefined;
  if (kind === "story" && !STORY_FOLDER_NAME.test(segments[4] as string)) return undefined;
  return segments;
}
