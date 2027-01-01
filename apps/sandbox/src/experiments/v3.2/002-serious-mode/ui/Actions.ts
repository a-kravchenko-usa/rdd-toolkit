import { guidanceFor, superstoryGuidance, type CommandId, type ComposerRequest } from "@rdd-toolkit/presentation/commands";
import { nameOf, versionOf, type State } from "../bench.js";
import { statusOf } from "../records.js";
import type { IconName } from "./icons.js";

// WHAT CAN BE STARTED, and where: each command belongs to one row of the tree. The rules are Studio's own (`guidanceFor`, `superstoryGuidance` of the presentation package): what is suggested,
// what needs the user's direction, what is withheld and why. Pressing one opens the composer and sends nothing. Fixes, Issues, Release Blockers, Fundamental and its documents have no command in
// Studio, so they have none here.

export interface Action {
  readonly label: string;
  readonly icon?: IconName;
  readonly request: ComposerRequest;
  /** Why it is suggested, needs direction or is withheld. */
  readonly why?: string | undefined;
  readonly blocked: boolean;
  readonly suggested: boolean;
  readonly name: string;
}
export interface Actions { readonly items: readonly Action[]; readonly note: string }

const never = (): undefined => undefined;
/** Why nothing starts in a version, if so. */
function closedOf(state: State, path: string): string | undefined {
  const version = versionOf(path) ?? "";
  const { state: status } = statusOf(state.facts, path.split("/").slice(0, 3).join("/"));
  return status === "development" ? undefined : `${version} is ${status === "released" ? "recorded Released" : "of unknown status"}`;
}
const nameFor = (label: string, subject: string, request: ComposerRequest, why: string | undefined): string => `${label} for ${subject}: starts /${request.command}${why === undefined ? "" : `; ${why}`}`;
function start(label: string, icon: IconName, command: CommandId, target: ComposerRequest["target"], why?: string): Action {
  const request = { command, target };
  return { label, icon, request, why, blocked: why !== undefined, suggested: false, name: nameFor(label, target.path === null ? "the project" : nameOf(target.path.replace(/\/stories$/, "")), request, why) };
}

export const newVersion = (): Action => start("New Version", "plus", "rdd-register-version", { kind: "none", path: null });

export function versionActions(state: State, path: string): Actions {
  const closed = closedOf(state, path);
  return {
    items: [
      start("New Story", "plus", "rdd-specify", { kind: "stories", path: `${path}/stories` }, closed),
      start("Report a defect", "defect", "rdd-fix", { kind: "version", path }, closed),
      start("Release", "release", "rdd-release-version", { kind: "version", path }, closed),
      start("Rename Version", "pencil", "rdd-rename-version", { kind: "version", path }, closed),
    ],
    note: closed === undefined ? "Release records a release that your team has already performed." : `${closed}: its documents are read-only and nothing starts here.`,
  };
}

export function superstoryActions(state: State, path: string): Actions {
  const closed = closedOf(state, path);
  const guidance = superstoryGuidance(state.facts, path, [], never);
  return {
    items: [
      start("New Story in it", "plus", "rdd-specify", { kind: "superstory", path }, closed),
      ...guidance.rows.map((row): Action => {
        const request = { command: row.command, target: { kind: "superstory" as const, path } };
        const blocked = row.access.kind === "withheld";
        const why = row.access.kind === "withheld" ? row.access.why : row.suggested;
        return { label: row.name, icon: row.command === "rdd-superstory" ? "pencil" : "refresh", request, why, blocked, suggested: row.suggested !== undefined, name: nameFor(row.name, nameOf(path), request, why) };
      }),
    ],
    note: `${guidance.summary}. ${guidance.note}`,
  };
}

/** The six stages of a Story, in their order. */
export function storyActions(state: State, path: string): Actions {
  const guidance = guidanceFor(state.facts, path, never);
  return {
    items: guidance.rows.map((row): Action => {
      const request = { command: row.command, target: { kind: "story" as const, path } };
      const why = row.access.kind === "offered" ? row.suggested : row.access.why;
      return { label: row.stage, request, why, blocked: row.access.kind === "withheld", suggested: row.suggested !== undefined, name: nameFor(`Run ${row.stage}`, nameOf(path), request, why) };
    }),
    note: guidance.note,
  };
}
