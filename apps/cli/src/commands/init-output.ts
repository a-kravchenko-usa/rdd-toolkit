import type { InitializationConflict, InitializationLeftover, InitializationPlanEntry, InitializationResult } from "@rdd-toolkit/core";

type Previewed = Extract<InitializationResult, { status: "previewed" }>;
type AlreadyInitialized = Extract<InitializationResult, { status: "already-initialized" }>;
type Initialized = Extract<InitializationResult, { status: "initialized" }>;
type Failed = Extract<InitializationResult, { status: "failed" }>;
type Interrupted = Extract<InitializationResult, { status: "interrupted" }>;

const label = (entry: Pick<InitializationPlanEntry, "path" | "type">): string => (entry.type === "directory" ? `${entry.path}/` : entry.path);

/** An integration's entry ends with ` (<id>)`; a core entry is unchanged (FR-010). */
const attributed = (text: string, integration: string | undefined): string => (integration === undefined ? text : `${text} (${integration})`);

/** The listing of labels (as in `created`), each attributed to its integration when it has one. */
const attributedList = (labels: readonly string[], paths: Readonly<Record<string, string>>): string[] =>
  labels.map((l) => `  ${attributed(l, paths[l])}`);

/** `integration claude-code` or `integrations a, b`: the selected ids, sorted, for the summary lines. */
const integrationsPhrase = (ids: readonly string[]): string => `integration${ids.length === 1 ? "" : "s"} ${[...ids].sort().join(", ")}`;

/** The text of one conflict reason (plan §4). */
export function conflictText(conflict: InitializationConflict, type: InitializationPlanEntry["type"]): string {
  switch (conflict.reason) {
    case "different-content":
      return "a file with different content exists";
    case "symbolic":
      return "a symbolic link exists";
    case "wrong-type":
      return type === "file"
        ? "a directory or other non-file exists where a file is planned"
        : "a file or other non-directory exists where a directory is planned";
    case "case-variant":
      return conflict.detail === undefined
        ? "an entry differing only by letter case exists"
        : `an entry differing only by letter case exists: ${JSON.stringify(conflict.detail)}`;
    case "cannot-examine":
      return `cannot be examined (${conflict.detail ?? "UNKNOWN"})`;
    case "incomplete-initial-version":
      return 'it holds an incomplete initial version and the project is no longer empty; move or remove this folder, then run "rdd init" again';
  }
}

const plural = (count: number, noun: string): string => `${count} ${noun}${count === 1 ? "" : "s"}`;

/** The refusal message, identical for a preview and a real run. It is the message of an operational failure. */
export function refusalMessage(plan: readonly InitializationPlanEntry[]): string {
  const conflicts = plan.filter((e) => e.action === "conflict" && e.conflict !== undefined);
  return [
    `initialization refused because of ${plural(conflicts.length, "conflict")}; nothing was changed`,
    ...conflicts.map((e) => `  ${attributed(label(e), e.integration)}: ${conflictText(e.conflict as InitializationConflict, e.type)}`),
  ].join("\n");
}

export function hasConflicts(plan: readonly InitializationPlanEntry[]): boolean {
  return plan.some((e) => e.action === "conflict");
}

/** The preview plan, written to stdout. */
export function renderPreview(result: Previewed, integrations: readonly string[] = []): string {
  const lines = [`Project root: ${result.root}`, "Plan:"];
  for (const entry of result.plan) {
    const detail = entry.action === "conflict" && entry.conflict !== undefined ? `: ${conflictText(entry.conflict, entry.type)}` : "";
    lines.push(`  ${entry.action.padEnd(9)}  ${attributed(label(entry), entry.integration)}${detail}`);
  }
  const count = (action: InitializationPlanEntry["action"]): number => result.plan.filter((e) => e.action === action).length;
  if (result.initialVersion !== undefined) lines.push(`Version ${result.initialVersion} will be registered as In Development.`);
  const heading = integrations.length === 0 ? "Dry run" : `Dry run with ${integrationsPhrase(integrations)}`;
  lines.push(`${heading}: no changes were made (${count("create")} to create, ${count("unchanged")} unchanged, ${plural(count("conflict"), "conflict")}).`);
  return `${lines.join("\n")}\n`;
}

export function renderAlreadyInitialized(result: AlreadyInitialized): string {
  return [
    `Project root: ${result.root}`,
    `Already initialized with methodology ${result.methodologyVersion}. Nothing was changed: rdd init does not update or verify an initialized project.`,
  ]
    .join("\n")
    .concat("\n");
}

/** The success report, written to stdout. An empty section is omitted. */
export function renderInitialized(result: Initialized, integrations: readonly string[] = []): string {
  const lines = [`Project root: ${result.root}`];
  if (result.created.length > 0) lines.push("Created:", ...attributedList(result.created, result.integrationPaths));
  if (result.unchanged.length > 0) lines.push("Unchanged:", ...attributedList(result.unchanged, result.integrationPaths));
  if (result.initialVersion !== undefined) lines.push(`Version ${result.initialVersion} is registered as In Development.`);
  const what = integrations.length === 0 ? `methodology ${result.methodologyVersion}` : `methodology ${result.methodologyVersion} and ${integrationsPhrase(integrations)}`;
  lines.push(`Initialized with ${what}: ${result.created.length} created, ${result.unchanged.length} unchanged.`);
  return `${lines.join("\n")}\n`;
}

const NO_MANIFEST = "No manifest was written by this run.";

function leftoverBlock(leftovers: readonly InitializationLeftover[]): string[] {
  return leftovers.length === 0 ? [] : ["Temporary files that could not be removed:", ...leftovers.map((l) => `  ${l.path}: ${l.reason}`)];
}

function createdBlock(created: readonly string[], when: "failure" | "interruption", paths: Readonly<Record<string, string>>): string[] {
  return created.length === 0 ? ["Nothing was created."] : [`Created before the ${when}:`, ...attributedList(created, paths)];
}

/** The failure message (an operational failure): what failed, what this run had created, and how to recover. */
export function failureMessage(result: Failed): string {
  return [
    `cannot create ${JSON.stringify(result.failure.path)}: ${result.failure.reason}`,
    ...createdBlock(result.created, "failure", result.integrationPaths),
    ...leftoverBlock(result.leftovers),
    `${NO_MANIFEST} Run "rdd init" again after resolving the cause.`,
  ].join("\n");
}

/** The interruption message: the message of the outcome that ends with exit code 130. */
export function interruptionMessage(result: Interrupted): string {
  return [
    "initialization was interrupted",
    ...createdBlock(result.created, "interruption", result.integrationPaths),
    ...leftoverBlock(result.leftovers),
    `${NO_MANIFEST} Run "rdd init" again to complete the initialization.`,
  ].join("\n");
}

/** One warning line (for stderr) per temporary file that could not be removed after a successful initialization. */
export function leftoverWarnings(leftovers: readonly InitializationLeftover[]): string {
  return leftovers.map((l) => `rdd: warning: the temporary file ${JSON.stringify(l.path)} could not be removed: ${l.reason}; it is not part of the project\n`).join("");
}
