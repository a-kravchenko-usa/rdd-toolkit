import { STORIES_FOLDER } from "../../../core/src/shared/targets.js";
import type { Guidance, SuperstoryGuidance } from "../commands/index.js";
import type { PartDifference } from "../foundation/index.js";
import type { WorldState } from "../world/city.js";
import { ONGOING_PATH, closedWords, type ActionRequest } from "../world/ongoing.js";
import { outOfDateAt } from "../world/superstory.js";
import type { Row } from "./outline.js";

// WHAT CAN BE STARTED FROM A ROW (Story v3.2/002, plan 3.8; FR-036, FR-037, FR-056): each command on the row of the thing it concerns. Pure. Whether a version takes a command, what a Story's and a
// Superstory's guidance says and why a command is not available are the world's and the letter's rules, which are handed in or asked here; nothing is judged a second time. An action that is not offered
// stays, with today's reason. Fixes, Issues, Release Blockers, documents and Fundamental have no command in Studio, so they have none here.

export interface RowAction {
  readonly request: ActionRequest;
  /** Its word: "New Story", or the stage. */
  readonly label: string;
  /** What it says of itself: why it is suggested, needs the user's direction or is not offered. */
  readonly why?: string | undefined;
  readonly suggested: boolean;
  /** It starts nothing; `why` says the reason. */
  readonly withheld: boolean;
  /** Its whole name, for assistive technology. */
  readonly name: string;
}

export interface RowActions {
  readonly items: readonly RowAction[];
  /** What is said of them as a whole. */
  readonly note: string | undefined;
}

export interface ActionRules {
  readonly world: WorldState;
  /** Why a command cannot be started here at all, or `undefined`. */
  readonly unavailable: (command: ActionRequest["command"]) => string | undefined;
  readonly guidance: (story: string) => Guidance;
  readonly superstoryGuidance: (superstory: string, outOfDate: readonly PartDifference[]) => SuperstoryGuidance;
}

const nameOf = (path: string): string => path.slice(path.lastIndexOf("/") + 1);

type Said = { readonly kind: "suggested" | "direction" | "withheld"; readonly why: string } | undefined;
const SAID = { suggested: "suggested", direction: "needs your direction", withheld: "unavailable" } as const;
function action(label: string, subject: string, request: ActionRequest, said: Said, verb = label): RowAction {
  return {
    request, label, suggested: said?.kind === "suggested", withheld: said?.kind === "withheld",
    ...(said === undefined ? {} : { why: said.kind === "direction" ? `Needs you: ${said.why}` : said.why }),
    name: `${verb} for ${subject}: starts /${request.command}${said === undefined ? "" : `; ${SAID[said.kind]}: ${said.why}`}`,
  };
}
const withheld = (why: string | undefined): Said => (why === undefined ? undefined : { kind: "withheld", why });

/** The actions of a row, or `undefined` where Studio has none. A stage's one action is its Story's. */
export function actionsOf(row: Row, { world, unavailable, guidance, superstoryGuidance }: ActionRules): RowActions | undefined {
  const { kind, path } = row;
  const { facts } = world;
  const version = path.split("/")[2] ?? "";
  switch (kind) {
    case "area": {
      if (path !== ONGOING_PATH || world.ongoing.kind !== "city") return undefined;
      return { items: [action("New Version", "the project", { command: "rdd-register-version", target: { kind: "none", path: null } }, withheld(unavailable("rdd-register-version")))], note: undefined };
    }
    case "version": {
      const closed = closedWords(facts, version);
      const stories = `${path}/${STORIES_FOLDER}`;
      const folder = world.ongoing.kind === "city" && world.ongoing.city.info.get(stories)?.rec?.kind === STORIES_FOLDER ? undefined : `${version} has no ${STORIES_FOLDER} folder`;
      const own = { kind: "version", path } as const;
      const start = (label: string, request: ActionRequest, more?: string): RowAction => action(label, version, request, withheld(unavailable(request.command) ?? closed ?? more));
      return {
        items: [
          start("New Story", { command: "rdd-specify", target: { kind: STORIES_FOLDER, path: stories } }, folder),
          start("Report a defect", { command: "rdd-fix", target: own }),
          start("Release", { command: "rdd-release-version", target: own }),
          start("Rename Version", { command: "rdd-rename-version", target: own }),
        ],
        note: closed === undefined ? "Release records a release that your team has already performed." : `${closed}: nothing starts here.`,
      };
    }
    case "superstory": {
      const target = { kind: "superstory", path } as const;
      const said = superstoryGuidance(path, outOfDateAt(facts, path));
      return {
        items: [
          action("New Story in it", nameOf(path), { command: "rdd-specify", target }, withheld(unavailable("rdd-specify") ?? closedWords(facts, version))),
          ...said.rows.map(({ command, name, access, suggested }) => action(name, nameOf(path), { command, target }, access.kind === "withheld" ? { kind: "withheld", why: access.why } : suggested === undefined ? undefined : { kind: "suggested", why: suggested })),
        ],
        note: `${said.summary}. ${said.note}`.trim(),
      };
    }
    case "story": {
      const { rows, note } = guidance(path);
      return {
        items: rows.map(({ stage, command, access, suggested }) =>
          action(stage, nameOf(path), { command, target: { kind: "story", path } }, access.kind !== "offered" ? { kind: access.kind, why: access.why } : suggested === undefined ? undefined : { kind: "suggested", why: suggested }, `Run ${stage}`)),
        note,
      };
    }
    default:
      return undefined;
  }
}

/** The one action that is drawn on a row: the suggested one, else the first that can be started; the others stand behind one key. */
export function usualOf({ items }: RowActions): { readonly usual: RowAction | undefined; readonly others: readonly RowAction[] } {
  const usual = items.find((item) => item.suggested && !item.withheld) ?? items.find((item) => !item.withheld);
  return { usual, others: items.filter((item) => item !== usual) };
}
