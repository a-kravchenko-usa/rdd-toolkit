import type {
  AdoptionBlocking,
  AdoptionFileEntry,
  AdoptionInspection,
  AdoptionPathEntry,
  AdoptionResult,
  InitializationLeftover,
  UnverifiableReason,
} from "@rdd-toolkit/core";
import { conflictText } from "./init-output.js";

type AlreadyInitialized = Extract<AdoptionResult, { status: "already-initialized" }>;
type Adopted = Extract<AdoptionResult, { status: "adopted" }>;
type Failed = Extract<AdoptionResult, { status: "failed" }>;
type Interrupted = Extract<AdoptionResult, { status: "interrupted" }>;

/** The sentence every eligible report and every confirmed adoption ends with, before the summary (BR-9, C-10). */
export const MANAGED_STATEMENT =
  "Only verified and recorded resources are managed by the Toolkit. Adoption does not certify that the project is complete, consistent or ready for development.";

const plural = (count: number, noun: string): string => `${count} ${noun}${count === 1 ? "" : "s"}`;
const kindWidth = 9;

/** Words an adapter's note for an integration file; supplied by the command so this module stays pure. */
export type NoteFor = (integration: string, path: string) => string | undefined;

/** The fixed reason texts of an unverifiable entry (plan §1.4). `type` decides the wording of a wrong type. */
export function reasonText(reason: UnverifiableReason, type: "file" | "directory"): string {
  switch (reason.kind) {
    case "symbolic":
      return "a symbolic link (not followed)";
    case "wrong-type":
      return type === "file" ? "a directory or other non-file" : "a file or other non-directory";
    case "case-variant":
      return reason.name === undefined
        ? "an entry differing only by letter case exists"
        : `an entry differing only by letter case exists: ${JSON.stringify(reason.name)}`;
    case "cannot-examine":
      return `cannot be examined (${reason.code})`;
    case "cannot-read":
      return `cannot be read (${reason.code})`;
    case "parent":
      return `its parent "${reason.path}/" is not a verifiable directory`;
  }
}

const fileState = (entry: AdoptionFileEntry): string =>
  entry.state === "unverifiable" && entry.reason !== undefined ? `unverifiable: ${reasonText(entry.reason, "file")}` : entry.state;

const pathLabel = (entry: AdoptionPathEntry): string => (entry.type === "directory" ? `${entry.path}/` : entry.path);

const pathState = (entry: AdoptionPathEntry): string =>
  entry.state === "unverifiable" && entry.reason !== undefined ? `unverifiable: ${reasonText(entry.reason, entry.type === "directory" ? "directory" : "file")}` : entry.state;

/** Rows `  <path>  <kind>  <state>`, the path and kind columns padded to their longest entry in the section. */
function rows(items: readonly { label: string; kind: string; state: string }[]): string[] {
  const width = Math.max(0, ...items.map((i) => i.label.length));
  return items.map((i) => `  ${i.label.padEnd(width)}  ${i.kind.padEnd(kindWidth)}  ${i.state}`);
}

const fileRows = (entries: readonly AdoptionFileEntry[]): string[] => rows(entries.map((e) => ({ label: e.path, kind: e.kind, state: fileState(e) })));

/** Every inspected file, core first, then each integration's, as the counts and the lists use them. */
function allFiles(inspection: AdoptionInspection): AdoptionFileEntry[] {
  return [...inspection.resources, ...inspection.integrations.flatMap((i) => i.files)];
}

export function counts(inspection: AdoptionInspection): { recorded: number; notManaged: number } {
  const files = allFiles(inspection);
  const recorded = files.filter((e) => e.state === "identical").length;
  return { recorded, notManaged: files.length - recorded };
}

/** The notes of the inspection block (plan §4.1): adapter notes for non-identical integration files, then the integrations with nothing verified. */
function notes(inspection: AdoptionInspection, noteFor: NoteFor, confirmed: boolean): string[] {
  const lines: string[] = [];
  for (const integration of inspection.integrations) {
    for (const file of integration.files) {
      if (file.state === "identical") continue;
      const note = noteFor(integration.id, file.path);
      if (note !== undefined) lines.push(`  ${file.path} (${integration.id}): ${note}.`);
    }
  }
  for (const integration of inspection.integrations) {
    if (integration.files.some((f) => f.state === "identical")) continue;
    lines.push(
      `  Integration ${integration.id}: no file is identical, so it ${confirmed ? "is recorded" : "would be recorded"} with no resources; that does not make the integration ready to use.`,
    );
  }
  return lines.length === 0 ? [] : ["Notes:", ...lines];
}

/** The inspection block: stdout of a report, a refusal and a confirmed adoption. An empty section is omitted. */
export function renderInspection(root: string, inspection: AdoptionInspection, noteFor: NoteFor, confirmed = false): string[] {
  const lines = [`Project root: ${root}`, `Bundled methodology: ${inspection.methodologyVersion}`];
  if (inspection.resources.length > 0) lines.push("Methodology resources:", ...fileRows(inspection.resources));
  for (const integration of inspection.integrations) lines.push(`Integration ${integration.id}:`, ...fileRows(integration.files));
  if (inspection.structure.length > 0) {
    lines.push("Project structure:", ...rows(inspection.structure.map((e) => ({ label: pathLabel(e), kind: e.type, state: pathState(e) }))));
  }
  if (inspection.manifestPath.length > 0) {
    lines.push("Project manifest:", ...rows(inspection.manifestPath.map((e) => ({ label: pathLabel(e), kind: e.type, state: pathState(e) }))));
  }
  lines.push(...notes(inspection, noteFor, confirmed));
  return lines;
}

/** A report with no blocking finding (exit 0): the inspection, the statement and the summary line. */
export function renderReport(root: string, inspection: AdoptionInspection, noteFor: NoteFor): string {
  const { recorded, notManaged } = counts(inspection);
  const lines = [
    ...renderInspection(root, inspection, noteFor),
    MANAGED_STATEMENT,
    `Report only: nothing was changed. "rdd adopt --confirm" would record ${plural(recorded, "resource")} as identical to the bundled methodology ${inspection.methodologyVersion}; ${notManaged} would not be managed.`,
  ];
  return `${lines.join("\n")}\n`;
}

/** A report or confirmed run with a blocking finding: only the inspection goes to stdout; the findings are the failure message. */
export function renderBlocked(root: string, inspection: AdoptionInspection, noteFor: NoteFor): string {
  return `${renderInspection(root, inspection, noteFor).join("\n")}\n`;
}

const attributed = (entry: AdoptionFileEntry): string => (entry.integration === undefined ? entry.path : `${entry.path} (${entry.integration})`);

/** The success report, written to stdout. */
export function renderAdopted(result: Adopted, selected: readonly string[], noteFor: NoteFor): string {
  const { inspection } = result;
  const { recorded, notManaged } = counts(inspection);
  const files = allFiles(inspection);
  const lines = [...renderInspection(result.root, inspection, noteFor, true), "Created:", ...result.created.map((c) => `  ${c}`)];
  lines.push("Recorded:", ...files.filter((e) => e.state === "identical").map((e) => `  ${attributed(e)}`));
  const unmanaged = files.filter((e) => e.state !== "identical");
  if (unmanaged.length > 0) lines.push("Not managed:", ...unmanaged.map((e) => `  ${attributed(e)}`));
  const heading = selected.length === 0 ? "Adopted" : `Adopted with integration${selected.length === 1 ? "" : "s"} ${[...selected].sort().join(", ")}`;
  lines.push(MANAGED_STATEMENT, `${heading}: ${plural(recorded, "resource")} recorded as identical to the bundled methodology ${inspection.methodologyVersion}; ${notManaged} not managed.`);
  return `${lines.join("\n")}\n`;
}

export function renderAlreadyInitialized(result: AlreadyInitialized): string {
  return `${[
    `Project root: ${result.root}`,
    `Already initialized with methodology ${result.methodologyVersion}. Nothing was changed: rdd adopt does not update or verify an initialized project.`,
  ].join("\n")}\n`;
}

function blockingLines(finding: AdoptionBlocking, version: string): string[] {
  if (finding.kind === "manifest-path") {
    return [
      "  the project manifest cannot be created safely:",
      ...finding.conflicts.map((c) => {
        const label = c.type === "directory" ? `${c.path}/` : c.path;
        const text = c.appeared === true ? "an entry appeared at this path after planning (EEXIST)" : conflictText(c.conflict, c.type);
        return `    ${label}: ${text}`;
      }),
    ];
  }
  if (finding.noneFound) {
    return ["  no RDD methodology was found: none of the bundled methodology's governing documents exists. A new project is started with \"rdd init\"."];
  }
  return [
    `  no governing document matches the bundled methodology ${version}, so the methodology this project follows cannot be established:`,
    ...finding.governing.map((e) => `    ${e.path}: ${fileState(e)}`),
  ];
}

/** The blocking report: the message of an operational failure (FR-008, plan §4.3). */
export function blockingMessage(inspection: AdoptionInspection): string {
  return [
    `adoption refused because of ${plural(inspection.blocking.length, "blocking finding")}`,
    ...inspection.blocking.flatMap((f) => blockingLines(f, inspection.methodologyVersion)),
    "Nothing was changed.",
  ].join("\n");
}

const NO_MANIFEST = 'No manifest was written by this run. Run "rdd adopt --confirm" again after resolving the cause.';

function leftoverBlock(leftovers: readonly InitializationLeftover[]): string[] {
  return leftovers.length === 0 ? [] : ["Temporary files that could not be removed:", ...leftovers.map((l) => `  ${l.path}: ${l.reason}`)];
}

function createdBlock(created: readonly string[], when: "failure" | "interruption"): string[] {
  return created.length === 0 ? ["Nothing was created."] : [`Created before the ${when}:`, ...created.map((c) => `  ${c}`)];
}

/** The failure message (an operational failure): what failed, what this run had created, and how to recover. */
export function failureMessage(result: Failed): string {
  return [
    `cannot create ${JSON.stringify(result.failure.path)}: ${result.failure.reason}`,
    ...createdBlock(result.created, "failure"),
    ...leftoverBlock(result.leftovers),
    NO_MANIFEST,
  ].join("\n");
}

/** The interruption message: the message of the outcome that ends with exit code 130. A report run changed nothing. */
export function interruptionMessage(result: Interrupted): string {
  if (!result.confirm) return ["adoption was interrupted", "Nothing was changed."].join("\n");
  return ["adoption was interrupted", ...createdBlock(result.created, "interruption"), ...leftoverBlock(result.leftovers), NO_MANIFEST].join("\n");
}
