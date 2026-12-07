import { COORDINATION_STATE_PATH, PROJECT_MANIFEST_PATH } from "@rdd-toolkit/core";
import type { ChangedList, PlanDirectory, PlanEntry, PlanReason, PlanReport, PlanRole, RunState, UpdateResult } from "@rdd-toolkit/core";
import { display, reasonWords } from "./validate-output.js";

// The wording of `rdd update` (Story 007, plan PD-7): pure functions from Core's structured result
// to text. Core words nothing. Every value that comes from the filesystem or the project is escaped
// with `display`, so each diagnostic is one line; no output carries file content or a checksum of a
// user file, and no message about the coordination state says why it exists.

type Of<S extends UpdateResult["status"]> = Extract<UpdateResult, { status: S }>;

const quoted = (value: string): string => `"${display(value)}"`;
const byText = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

/** The closing statement of every report: the fixed facts about what the update changes and what its manifest says (FR-019, PC-9). */
export const CLOSING_STATEMENT: readonly string[] = [
  "Only managed methodology files and the manifest are changed. Knowledge, Stories and registries are not migrated or read, and no file is deleted.",
  "In the manifest, the records of replaced, created and current files describe bytes verified or written during the update; kept records are preserved from before and say nothing about the current files. The manifest does not certify the project, its current file contents or its readiness.",
  'Run "rdd validate" to check the project\'s structure.',
];

/** What a replacement means for who can reach the file (PC-3, PC-8). */
export const REPLACEMENT_CONSEQUENCES =
  "A replaced file becomes a new file with the same POSIX permission bits. Its owner becomes the user running the update, and ACLs, extended attributes and other hard links of the old file are not carried over, so who can actually access it may differ.";

// ---- The plan -------------------------------------------------------------------------------

const roleText = (role: PlanRole): string => (role.owner === "core" ? role.kind : `${role.kind} (${role.owner})`);

/** The kind column: the kind alone for a core file, with the integration for a contribution, and `adapter file` for a file only an adapter contributes. */
function kindLabel(entry: PlanEntry): string {
  if (entry.integration === undefined) return entry.kind;
  return entry.origin === "adapter" ? `${entry.kind} (${entry.integration}, adapter file)` : `${entry.kind} (${entry.integration})`;
}

const bits = (mode: number): string => mode.toString(8).padStart(4, "0");

const KEPT_TAIL = "the methodology file did not change, so its existing record is kept; nothing is claimed about the current file";

function reasonText(entry: PlanEntry): string {
  const reason: PlanReason = entry.reason;
  const replaceTail = (): string => {
    const kept = entry.replacement === undefined ? "" : `; permission bits ${bits(entry.replacement.mode)} are kept`;
    const links = entry.replacement?.otherLinks === true ? "; it has other hard links, which keep the old content" : "";
    return `${kept}${links}`;
  };
  switch (reason.kind) {
    case "unmodified":
      return `unmodified since it was recorded; the bundled file differs${replaceTail()}`;
    case "role-changed-unmodified":
      return `unmodified; its role changes from ${roleText(reason.from)} to ${roleText(reason.to)}${replaceTail()}`;
    case "absent":
      return "nothing exists at this path";
    case "equals-target":
      return "already equal to the bundled file";
    case "kept-differs":
      return `differs from its record; ${KEPT_TAIL}`;
    case "kept-unverifiable":
      return `cannot be verified: ${reasonWords(reason.detail, "file")}; ${KEPT_TAIL}`;
    case "customized-template":
      return "customized template: differs from its record and from the bundled file";
    case "unrecorded-differs":
      return "not recorded and differs from the bundled file";
    case "unrecorded-unverifiable":
      return `not recorded and cannot be verified: ${reasonWords(reason.detail, "file")}`;
    case "retired":
      return "no longer part of the methodology; management ends; not examined; no deletion is performed";
    case "modified":
      return "modified: differs from its record and from the bundled file";
    case "role-changed": {
      const state = reason.detail === undefined ? "differs from its record and from the bundled file" : `cannot be verified: ${reasonWords(reason.detail, "file")}`;
      return `its role changes from ${roleText(reason.from)} to ${roleText(reason.to)} and it ${state}`;
    }
    case "cannot-replace":
      return `must be replaced but cannot be verified: ${reasonWords(reason.detail, "file")}`;
  }
}

interface Row {
  readonly sortKey: string;
  readonly label: string;
  readonly kind: string;
  readonly action: string;
  readonly reason: string;
}

function planRows(entries: readonly PlanEntry[], directories: readonly PlanDirectory[]): string[] {
  const rows: Row[] = [
    ...entries.map((entry) => ({ sortKey: entry.path, label: display(entry.path), kind: kindLabel(entry), action: entry.action, reason: reasonText(entry) })),
    ...directories.map((directory) => ({ sortKey: directory.path, label: `${display(directory.path)}/`, kind: "directory", action: "create", reason: `needed for ${display(directory.neededFor)}` })),
  ].sort((a, b) => byText(a.sortKey, b.sortKey));
  const width = (pick: (row: Row) => string): number => Math.max(0, ...rows.map((row) => pick(row).length));
  const [labelWidth, kindWidth, actionWidth] = [width((r) => r.label), width((r) => r.kind), width((r) => r.action)];
  return rows.map((row) => `  ${row.label.padEnd(labelWidth)}  ${row.kind.padEnd(kindWidth)}  ${row.action.padEnd(actionWidth)}  ${row.reason}`);
}

/** The notice for coordination state that the preview or the up-to-date check observed. It never says why the state exists. */
export function lockNotice(name: string): string {
  return `Note: ${quoted(name)} exists. A confirmed update will be refused while it exists; see "rdd update --help".`;
}

/** The report: header, plan, counts, consequences and the paths that are not managed afterwards. The closing statement is added by the caller. */
export function renderReport(report: PlanReport): string[] {
  const { counts } = report;
  const lines = [`Project root: ${report.root}`, `Methodology: project ${display(report.projectVersion)}, bundled ${display(report.bundledVersion)}`];
  if (report.lockObserved !== undefined) lines.push(lockNotice(report.lockObserved));
  lines.push("Plan:", ...planRows(report.entries, report.directories));
  lines.push(
    `Counts: ${counts.replace} replace, ${counts.create} create, ${counts.current} current, ${counts.keep} keep, ${counts.leave} leave, ${counts.retire} retire, ${counts.conflict} conflict, ${counts.directories} directories to create`,
  );
  if (report.replacements) lines.push(REPLACEMENT_CONSEQUENCES);
  const unmanaged = report.entries.filter((entry) => entry.action === "leave" || entry.action === "retire");
  if (unmanaged.length > 0) lines.push("Not managed after the update:", ...unmanaged.map((entry) => `  ${display(entry.path)}  ${entry.action}`));
  return lines;
}

// ---- The confirmation command ---------------------------------------------------------------

/** The hint to apply exactly the reviewed plan, in the four forms of FR-007 and PC-8. */
export function confirmationHint(root: string, identifier: string, cwdGiven: boolean): string {
  if (!cwdGiven) return `To apply exactly this plan, run: rdd update --confirm ${identifier}`;
  // A root with a character the display escaping changes cannot be shown safely in a command.
  if (display(root) !== root) return `To apply exactly this plan, run "rdd update --confirm ${identifier}" with --cwd set to the project root shown above.`;
  return `To apply exactly this plan, run: rdd update --cwd '${root.replaceAll("'", "'\\''")}' --confirm ${identifier}`;
}

// ---- The run state (what a confirmed run left behind) ----------------------------------------

function leftInPlace(runState: RunState | undefined): string[] {
  if (runState === undefined) return [];
  const rows = runState.leftovers.map((leftover) => `  ${display(leftover.path)}  ${display(leftover.reason)}`);
  switch (runState.lock.status) {
    case "left":
      rows.push(`  ${COORDINATION_STATE_PATH}  the lock could not be released: ${display(runState.lock.code)}`);
      break;
    case "vanished":
      rows.push(`  ${COORDINATION_STATE_PATH}  it was no longer present when the run ended`);
      break;
    case "changed":
      rows.push(`  ${COORDINATION_STATE_PATH}  it is not the state this run established; it was left in place`);
      break;
    default:
      break;
  }
  return rows;
}

/**
 * The run-state lines every confirmed outcome ends with (PC-6): `Nothing was changed.` only when
 * nothing was changed and nothing of the run remains; otherwise what is true and what is left.
 */
export function runStateLines(runState: RunState | undefined, changed: boolean): string[] {
  const rows = leftInPlace(runState);
  if (rows.length === 0) return changed ? [] : ["Nothing was changed."];
  return [...(changed ? [] : ["No methodology file and no manifest was changed."]), "Left in place:", ...rows];
}

// ---- Outcomes -------------------------------------------------------------------------------

/** The preview with no conflict (stdout, exit 0). */
export function renderPreview(result: Of<"previewed">, cwdGiven: boolean): string {
  return `${[
    ...renderReport(result),
    ...CLOSING_STATEMENT,
    `Plan identifier: ${result.identifier}`,
    confirmationHint(result.root, result.identifier, cwdGiven),
    "Report only: nothing was changed.",
  ].join("\n")}\n`;
}

/** The plan of a refusal (stdout): the report and the closing statement. */
export function renderRefusedReport(result: Of<"refused">): string {
  return `${[...renderReport(result), ...CLOSING_STATEMENT].join("\n")}\n`;
}

/** The message of a refusal because of conflicts (stderr, exit 1): the conflicts, then the run-state lines. */
export function conflictsMessage(result: Of<"refused">): string {
  return [
    `update refused because of ${result.conflicts.length} conflict(s)`,
    ...result.conflicts.map((entry) => `  ${display(entry.path)}: ${reasonText(entry)}`),
    ...runStateLines(result.runState, false),
  ].join("\n");
}

/** The equal-version outcome (stdout, exit 0). */
export function renderUpToDate(result: Of<"up-to-date">): string {
  const rows = leftInPlace(result.runState);
  const lines = [`Project root: ${result.root}`];
  lines.push(`Already up to date with methodology ${display(result.version)}. ${rows.length === 0 ? "Nothing was changed." : "No methodology file and no manifest was changed."}`);
  if (rows.length > 0) lines.push("Left in place:", ...rows);
  if (result.lockObserved !== undefined) lines.push(lockNotice(result.lockObserved));
  return `${lines.join("\n")}\n`;
}

/** The success report of a confirmed update (stdout, exit 0). */
export function renderUpdated(result: Of<"updated">): string {
  const counts = result.counts;
  const changed: Row[] = [
    ...result.changed.directories.map((path) => ({ sortKey: path, label: `${display(path)}/`, kind: "", action: "created", reason: "" })),
    ...result.changed.replaced.map((path) => ({ sortKey: path, label: display(path), kind: "", action: "replaced", reason: "" })),
    ...result.changed.created.map((path) => ({ sortKey: path, label: display(path), kind: "", action: "created", reason: "" })),
  ];
  const ordered = [...changed.filter((row) => row.label.endsWith("/")), ...changed.filter((row) => !row.label.endsWith("/")).sort((a, b) => byText(a.sortKey, b.sortKey))];
  ordered.push({ sortKey: PROJECT_MANIFEST_PATH, label: PROJECT_MANIFEST_PATH, kind: "", action: "replaced", reason: "" });
  const width = Math.max(...ordered.map((row) => row.label.length));
  const lines = [
    ...renderReport(result),
    "Changed:",
    ...ordered.map((row) => `  ${row.label.padEnd(width)}  ${row.action}`),
    ...CLOSING_STATEMENT,
    `Updated: methodology ${display(result.projectVersion)} to ${display(result.bundledVersion)}: ${counts.replace} replaced, ${counts.create} created, ${counts.current} current, ${counts.keep} kept, ${counts.leave + counts.retire} not managed.`,
  ];
  return `${lines.join("\n")}\n`;
}

/** The warnings of a successful update whose run state is not clean (stderr, after the commit point). */
export function updatedWarnings(runState: RunState | undefined): string {
  if (runState === undefined) return "";
  const lines = runState.leftovers.map((leftover) => `rdd: warning: the temporary file ${quoted(leftover.path)} could not be removed: ${display(leftover.reason)}; it is not part of the project`);
  switch (runState.lock.status) {
    case "left":
      lines.push(`rdd: warning: ${quoted(COORDINATION_STATE_PATH)} could not be released: ${display(runState.lock.code)}; remove it yourself once no update is running`);
      break;
    case "vanished":
      lines.push(`rdd: warning: ${quoted(COORDINATION_STATE_PATH)} was no longer present when the run ended`);
      break;
    case "changed":
      lines.push(`rdd: warning: ${quoted(COORDINATION_STATE_PATH)} is not the state this run established; it was left in place`);
      break;
    default:
      break;
  }
  return lines.map((line) => `${line}\n`).join("");
}

export const NOT_INITIALIZED_MESSAGE =
  'the working directory is not an initialized RDD project. Run "rdd init" to start a new project, or "rdd adopt" to attach an existing one.';

export const PLAN_DIFFERS_MESSAGE = 'the current update plan differs from the reviewed plan; run "rdd update" to review it again';

/** An unusable manifest or `.rdd` (the words of `rdd init`). */
export function manifestUnusableMessage(result: Of<"manifest-unusable">): string {
  const reason = result.reason;
  const text = reason.kind === "manifest" ? display(reason.text) : reason.kind === "discrepancy" ? "it cannot be used" : reasonWords(reason, "file");
  return `existing project manifest ${JSON.stringify(PROJECT_MANIFEST_PATH)} is invalid: ${text}; nothing was changed`;
}

export function downgradeMessage(result: Of<"downgrade-refused">): string {
  const lines = runStateLines(result.runState, false);
  const first = `the project records methodology ${display(result.projectVersion)}, which is later than the bundled methodology ${display(result.bundledVersion)}; an update never downgrades.`;
  return lines.length === 1 && lines[0] === "Nothing was changed." ? `${first} Nothing was changed.` : [first, ...lines].join("\n");
}

export function integrationUnregisteredMessage(result: Of<"integration-unregistered">): string {
  return `the project records the integration ${quoted(result.integration)}, and this Toolkit has no adapter for it, so the update cannot proceed. Nothing was changed.`;
}

/** A confirmed run that could not establish exclusivity (stderr, exit 1). */
export function exclusivityMessage(result: Of<"exclusivity-refused">): string {
  const reason = result.reason;
  const lines =
    reason.kind === "present"
      ? [
          `a confirmed update cannot start because ${quoted(reason.name)} exists`,
          "It may belong to an update that is running now, or remain from an earlier update or from someone else; the Toolkit cannot tell which.",
          `If you are sure that no "rdd update" is running for this project, remove ${quoted(reason.name)} yourself, then run "rdd update" to review what remains.`,
        ]
      : [`exclusive access for the update cannot be established: ${quoted(COORDINATION_STATE_PATH)} cannot be created (${display(reason.code)})`];
  return [...lines, ...runStateLines(result.runState, false)].join("\n");
}

export function planDiffersMessage(result: Of<"plan-differs">): string {
  return [PLAN_DIFFERS_MESSAGE, ...runStateLines(result.runState, false)].join("\n");
}

export function operationalFailureMessage(result: Of<"operational-failure">): string {
  return [result.message, ...runStateLines(result.runState, false)].join("\n");
}

const hasChanges = (changed: ChangedList | undefined): boolean => changed !== undefined && changed.directories.length + changed.replaced.length + changed.created.length > 0;

function changedBlock(changed: ChangedList | undefined, when: "failure" | "interruption"): string[] {
  if (changed === undefined || !hasChanges(changed)) return [];
  const rows = [
    ...changed.directories.map((path) => ({ key: path, text: `  ${display(path)}/  created` })),
    ...changed.replaced.map((path) => ({ key: path, text: `  ${display(path)}  replaced` })),
    ...changed.created.map((path) => ({ key: path, text: `  ${display(path)}  created` })),
  ];
  const directories = rows.slice(0, changed.directories.length);
  const files = rows.slice(changed.directories.length).sort((a, b) => byText(a.key, b.key));
  return [`Changed before the ${when}:`, ...[...directories, ...files].map((row) => row.text)];
}

/** What follows a failure or an interruption: what this run changed, what remains, and what to do (FR-013 item 6). */
function endingLines(changed: ChangedList | undefined, runState: RunState | undefined, when: "failure" | "interruption", confirmed: boolean): string[] {
  const changedSomething = hasChanges(changed);
  const lines = [...changedBlock(changed, when), ...runStateLines(runState, changedSomething)];
  if (changedSomething) lines.push("The project's methodology files may be a mix of versions until the update is completed. This run wrote no manifest.");
  if (changedSomething || leftInPlace(runState).length > 0 || confirmed) lines.push('Run "rdd update" again to review what remains.');
  return lines;
}

/** The failure of the application (stderr, exit 1). */
export function failureMessage(result: Of<"failed">): string {
  return [`cannot update ${quoted(result.failure.path)}: ${display(result.failure.reason)}`, ...endingLines(result.changed, result.runState, "failure", true)].join("\n");
}

/** The interruption (stderr, exit 130). A preview, and a confirmed run interrupted before it changed anything, say so. */
export function interruptionMessage(result: Of<"interrupted">): string {
  return ["update was interrupted", ...endingLines(result.changed, result.runState, "interruption", result.runState !== undefined)].join("\n");
}
