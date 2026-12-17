import type { CompletionEntry, CompletionRefusal, InitializationLeftover, InitializationResult, IntegrationPaths } from "@rdd-toolkit/core";
import { conflictText } from "./init-output.js";

// What `rdd init --agent <ids>` says in a project that is already initialized (Story v3/002, plan §3.1).

type Previewed = Extract<InitializationResult, { status: "completion-previewed" }>;
type Completed = Extract<InitializationResult, { status: "completed" }>;
type Failed = Extract<InitializationResult, { status: "completion-failed" }>;
type Interrupted = Extract<InitializationResult, { status: "completion-interrupted" }>;

const plural = (count: number, noun: string): string => `${count} ${noun}${count === 1 ? "" : "s"}`;
const phrase = (ids: readonly string[]): string => `integration${ids.length === 1 ? "" : "s"} ${[...ids].sort().join(", ")}`;
const label = (entry: Pick<CompletionEntry, "path" | "type">): string => (entry.type === "directory" ? `${entry.path}/` : entry.path);
const attributed = (text: string, integration: string): string => `${text} (${integration})`;

const WORDS: Readonly<Record<CompletionEntry["action"], string>> = {
  create: "create",
  record: "record",
  recorded: "unchanged",
  missing: "missing",
  changed: "changed",
  conflict: "conflict",
};

const NOT_REPAIRED = 'rdd init does not repair a recorded file. "rdd validate" reports the project\'s state.';

/** The message of a refusal. Nothing was changed, in a preview and in a real run alike. */
export function completionRefusalMessage(refusal: CompletionRefusal): string {
  switch (refusal.kind) {
    case "methodology-version":
      return refusal.relation === "earlier"
        ? `the project records methodology ${refusal.projectVersion} and this Toolkit bundles ${refusal.bundledVersion}; run "rdd update" first, then add the integration. Nothing was changed.`
        : `the project records methodology ${refusal.projectVersion}, which is newer than the ${refusal.bundledVersion} this Toolkit bundles; use a Toolkit that bundles it. Nothing was changed.`;
    case "record":
      return [
        `the project manifest's record of ${plural(refusal.problems.length, "file")} does not agree with this Toolkit; nothing was changed`,
        ...refusal.problems.map((p) => `  ${attributed(p.path, p.integration)}: ${p.problem === "not-contributed" ? "the integration does not install this path" : "the recorded kind, size or checksum differs from what the integration installs"}`),
      ].join("\n");
    case "owned":
      return [
        `${plural(refusal.problems.length, "path")} of the selected integrations ${refusal.problems.length === 1 ? "is" : "are"} recorded for another owner; nothing was changed`,
        ...refusal.problems.map((p) => `  ${attributed(p.path, p.integration)}: recorded for ${p.owner === null ? "the methodology" : `integration ${p.owner}`}`),
      ].join("\n");
    case "conflicts": {
      const conflicts = refusal.plan.filter((entry) => entry.action === "conflict" && entry.conflict !== undefined);
      return [
        `the integration cannot be completed because of ${plural(conflicts.length, "conflict")}; nothing was changed`,
        ...conflicts.map((entry) => `  ${attributed(label(entry), entry.integration)}: ${conflictText(entry.conflict as NonNullable<CompletionEntry["conflict"]>, entry.type)}`),
      ].join("\n");
    }
    case "exclusivity":
      return refusal.reason.kind === "present"
        ? `another run holds the project (${JSON.stringify(refusal.reason.name)} exists); nothing was changed. If no "rdd update" or "rdd init" is running, remove that file and try again.`
        : `exclusive access to the project cannot be established (${refusal.reason.code}); nothing was changed`;
  }
}

/** The preview, written to stdout. */
export function renderCompletionPreview(result: Previewed, ids: readonly string[]): string {
  const lines = [`Project root: ${result.root}`, "Plan:"];
  for (const entry of result.plan) {
    const detail = entry.action === "conflict" && entry.conflict !== undefined ? `: ${conflictText(entry.conflict, entry.type)}` : "";
    lines.push(`  ${WORDS[entry.action].padEnd(9)}  ${attributed(label(entry), entry.integration)}${detail}`);
  }
  const count = (action: CompletionEntry["action"]): number => result.plan.filter((e) => e.type === "file" && e.action === action).length;
  const conflicts = result.plan.filter((e) => e.action === "conflict" && e.conflict !== undefined).length;
  const notRepaired = count("missing") + count("changed");
  lines.push(`Dry run with ${phrase(ids)}: no changes were made (${count("create")} to create, ${count("record")} to record, ${count("recorded")} unchanged, ${notRepaired} not repaired, ${plural(conflicts, "conflict")}).`);
  if (notRepaired > 0) lines.push(NOT_REPAIRED);
  return `${lines.join("\n")}\n`;
}

/** The report of a run that ended well, written to stdout. An empty section is omitted. */
export function renderCompleted(result: Completed, ids: readonly string[]): string {
  const lines = [`Project root: ${result.root}`];
  const owner = (text: string, paths: IntegrationPaths): string => (paths[text] === undefined ? text : attributed(text, paths[text]));
  if (result.created.length > 0) lines.push("Created:", ...result.created.map((l) => `  ${owner(l, result.integrationPaths)}`));
  if (result.recorded.length > 0) lines.push("Recorded (already present and identical):", ...result.recorded.map((l) => `  ${owner(l, result.integrationPaths)}`));
  if (result.notRepaired.length > 0) lines.push("Not repaired:", ...result.notRepaired.map((e) => `  ${attributed(e.path, e.integration)}: recorded, and ${e.state === "missing" ? "missing" : "no longer as recorded"}`), NOT_REPAIRED);
  const files = result.created.filter((l) => !l.endsWith("/")).length;
  if (files > 0 || result.recorded.length > 0) lines.push(`Completed ${phrase(ids)}: ${files} ${files === 1 ? "file" : "files"} created, ${result.recorded.length} recorded${result.notRepaired.length > 0 ? `, ${result.notRepaired.length} not repaired` : ""}.`);
  else if (result.notRepaired.length > 0) lines.push(`Nothing was changed. ${plural(result.notRepaired.length, "recorded file")} of ${phrase(ids)} ${result.notRepaired.length === 1 ? "is" : "are"} not as recorded.`);
  else lines.push(`Already initialized with methodology ${result.methodologyVersion} and ${phrase(ids)}. Nothing was changed.`);
  return `${lines.join("\n")}\n`;
}

const NO_CHANGE = "The project manifest was not changed by this run.";

function blocks(result: { created: readonly string[]; leftovers: readonly InitializationLeftover[]; integrationPaths: IntegrationPaths }, when: "failure" | "interruption"): string[] {
  const lines = result.created.length === 0 ? ["Nothing was created."] : [`Created before the ${when}:`, ...result.created.map((l) => `  ${result.integrationPaths[l] === undefined ? l : attributed(l, result.integrationPaths[l])}`)];
  if (result.leftovers.length > 0) lines.push("Files that could not be removed:", ...result.leftovers.map((l) => `  ${l.path}: ${l.reason}`));
  return lines;
}

export function completionFailureMessage(result: Failed): string {
  return [`the integration could not be completed at ${JSON.stringify(result.failure.path)}: ${result.failure.reason}`, ...blocks(result, "failure"), `${NO_CHANGE} Run the same command again after resolving the cause.`].join("\n");
}

export function completionInterruptionMessage(result: Interrupted): string {
  return ["completing the integration was interrupted", ...blocks(result, "interruption"), `${NO_CHANGE} Run the same command again to finish.`].join("\n");
}
