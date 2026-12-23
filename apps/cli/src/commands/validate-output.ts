import type { ContractId, NotVerifiedNotice, UnverifiableReason, ValidationCheck, ValidationFinding, ValidationReason, ValidationResult } from "@rdd-toolkit/core";

// The wording of `rdd validate`: pure functions from Core's structured result to text (plan §4,
// PD-4, PD-11). Core words nothing; every message and hint is derived from the code and the
// structured reason, so Studio can reuse the result. No hint names a command that does not exist,
// promises repair or says which version of a file is right.

type Validated = Extract<ValidationResult, { status: "validated" }>;

/**
 * Escapes a value that comes from the filesystem or the project so that each diagnostic stays one
 * line (C-12): a backslash becomes `\\`, and every C0 control character, DEL, every C1 control
 * character and the line and paragraph separators U+2028 and U+2029 become `\u` and four lowercase
 * hexadecimal digits. Every other character is printed unchanged. Deterministic and reversible.
 */
export function display(text: string): string {
  let out = "";
  for (const char of text) {
    const code = char.codePointAt(0) ?? 0;
    if (char === "\\") out += "\\\\";
    else if (code <= 0x1f || (code >= 0x7f && code <= 0x9f) || code === 0x2028 || code === 0x2029) out += `\\u${code.toString(16).padStart(4, "0")}`;
    else out += char;
  }
  return out;
}

/** The fixed closing statement (FR-015, C-7). */
export const VALIDATION_STATEMENT =
  "Structural validation only: document content, Story status and workflow progress were not examined. Validation does not certify that the project is complete, consistent, current or ready for development.";

/**
 * The closing statement for a project whose record contracts were read (Story v2/006, FR-024). It says that only the
 * form of the contracted records was examined, never their meaning, and it never calls a record valid, complete or correct.
 */
export const VALIDATION_STATEMENT_WITH_RECORDS =
  "Structural validation and record-contract conformance only: the contracted records were checked for their form, not their meaning; other document content, and whether Story status and workflow progress are right, were not examined. Validation does not certify that the project is complete, consistent, current or ready for development.";

const quoted = (value: string): string => `"${display(value)}"`;

/** The words of an unverifiable entry, with every filesystem-derived value escaped. */
export function reasonWords(reason: UnverifiableReason, type: "file" | "directory"): string {
  switch (reason.kind) {
    case "symbolic":
      return "a symbolic link (not followed)";
    case "wrong-type":
      return type === "file" ? "a directory or other non-file" : "a file or other non-directory";
    case "case-variant":
      return reason.name === undefined ? "an entry differing only by letter case exists" : `an entry differing only by letter case exists: ${quoted(reason.name)}`;
    case "cannot-examine":
      return `cannot be examined (${display(reason.code)})`;
    case "cannot-read":
      return `cannot be read (${display(reason.code)})`;
    case "parent":
      return `its parent ${quoted(`${reason.path}/`)} is not a verifiable directory`;
  }
}

function anyReasonWords(reason: ValidationReason | undefined, type: "file" | "directory"): string {
  if (reason === undefined) return "";
  if (reason.kind === "manifest") return display(reason.text);
  if (reason.kind === "discrepancy") return "";
  return reasonWords(reason, type);
}

const CHECK_WORDS: Record<ValidationCheck, string> = {
  "recorded-resources": "the check of the recorded resources",
  "bundle-comparison": "the comparison of the records with the bundled methodology",
  "expected-resources": "the check for the resources the methodology expects",
  "knowledge-layout": "the Knowledge layout check",
  "temporary-files": "the check for temporary files",
};

interface Words {
  readonly message: string;
  readonly hint?: string;
}

export interface WordingContext {
  readonly projectVersion?: string;
  readonly bundledVersion?: string;
}

const CONTRACT_NAMES: Record<ContractId, string> = {
  C1: "Story stages (C1)",
  C2: "version status (C2)",
  C3: "Issue registry (C3)",
  C4: "Release Blocker registry (C4)",
  C5: "task progress (C5)",
  C6: "version metadata (C6)",
  C7: "Story name (C7)",
  C8: "Story 000 (C8)",
  C9: "version Stories summary (C9)",
  C10: "Superstory (C10)",
};

const RECORD_HINT = "informational only; see the methodology's record contracts; nothing was changed";

/** A record warning names the contract and, when there is one, a contracted constant, a matched identifier or a row position; never document text. */
function recordWords(finding: ValidationFinding, what: string): Words {
  const contract = finding.contract === undefined ? "record contract" : CONTRACT_NAMES[finding.contract];
  const label = finding.label === undefined ? "" : `, ${quoted(finding.label)}`;
  return { message: `${contract}${label}: ${what}`, hint: RECORD_HINT };
}

const typeOf = (finding: ValidationFinding): "file" | "directory" => finding.type ?? "file";
const kindOf = (finding: ValidationFinding): string => finding.kind ?? "resource";

/** The message and hint of one finding. */
export function findingWords(finding: ValidationFinding, context: WordingContext): Words {
  const type = typeOf(finding);
  const bundled = display(context.bundledVersion ?? "");
  const integration = finding.integration === undefined ? "" : display(finding.integration);
  switch (finding.code) {
    case "manifest-unusable":
      return {
        message: `the project manifest cannot be used: ${anyReasonWords(finding.reason, type)}`,
        hint: "restore it from your own backup if you have one; the Toolkit does not repair it",
      };
    case "manifest-discrepancy": {
      const discrepancy = finding.reason?.kind === "discrepancy" ? finding.reason.discrepancy : "not-in-methodology";
      const message =
        discrepancy === "not-in-methodology"
          ? `the record is not a resource of the bundled methodology ${bundled}`
          : discrepancy === "differs-from-methodology"
            ? `the record's kind, size or checksum differs from the bundled methodology ${bundled}`
            : discrepancy === "not-in-integration"
              ? `the record is not a file of integration ${integration}`
              : `the record's kind, size or checksum differs from what integration ${integration} installs`;
      return { message, hint: "the manifest may have been edited by hand" };
    }
    case "resource-missing":
      return { message: `${kindOf(finding)} file is missing`, hint: "restore the file if the project should have it" };
    case "resource-unusable":
      return { message: `${kindOf(finding)} file: ${anyReasonWords(finding.reason, "file")}`, hint: "replace it with a regular, readable file at this exact path" };
    case "resource-modified":
      return {
        message: `${kindOf(finding)} file differs from what was recorded`,
        hint: "expected if you customized it on purpose; validation does not say which version is right",
      };
    case "layout-missing":
      return {
        message: `the layout of methodology ${display(context.projectVersion ?? "")} requires this ${type}`,
        hint: "create it if the project follows the methodology's layout",
      };
    case "layout-unusable":
      return { message: anyReasonWords(finding.reason, type), hint: `replace it with a real ${type} at this exact path` };
    case "case-variant": {
      const name = finding.reason?.kind === "case-variant" ? finding.reason.name : undefined;
      return {
        message: name === undefined ? "an entry differing only by letter case exists" : `an entry differing only by letter case exists: ${quoted(name)}`,
        hint: "rename it to the exact expected name",
      };
    }
    case "record-missing":
      return recordWords(finding, "the anchor, row or field was not found in the document");
    case "record-unreadable":
      return recordWords(finding, "the document could not be read as a record");
    case "record-invalid":
      return recordWords(finding, "the value does not follow the record contract");
    case "record-ambiguous":
      return recordWords(finding, "more than one candidate was found, so no value was taken");
    case "temporary-file-present":
      return {
        message: "the name of a temporary file of rdd init, rdd adopt or rdd update; it may be left over from an earlier run or belong to an operation running now",
        hint: "confirm that no rdd init, rdd adopt or rdd update is running in this project before deciding what to do with it",
      };
  }
}

/** The message of one not-verified notice. */
export function noticeWords(notice: NotVerifiedNotice): string {
  const project = display(notice.projectVersion ?? "");
  const bundled = display(notice.bundledVersion ?? "");
  switch (notice.code) {
    case "version-not-bundled":
      return `the project uses methodology ${project} and the Toolkit bundles ${bundled}; there is no baseline for ${project}, so ${CHECK_WORDS[notice.check]} was not performed; nothing is migrated`;
    case "integration-not-registered":
      return `integration ${display(notice.integration ?? "")} has no registered adapter; its contribution and expected files were not compared (its recorded files at examinable paths were checked)`;
    case "resource-not-examined":
      return "the manifest records this path, but it is not a resource location of the bundled methodology or of a registered integration, so it was not examined";
    case "layout-rule-collision":
      return `the folder's name makes required entries collide (${(notice.names ?? []).map(quoted).join(", ")}), so they were not checked`;
    case "layout-rules-unsupported":
      return `no structural rules support methodology ${project}; the Knowledge layout was not checked`;
    case "manifest-unavailable":
      return `${CHECK_WORDS[notice.check]} was not performed because the project manifest cannot be used`;
  }
}

const pathLabel = (finding: ValidationFinding): string => `${display(finding.path)}${finding.type === "directory" ? "/" : ""}`;

function findingRows(findings: readonly ValidationFinding[], context: WordingContext): string[] {
  const pathWidth = Math.max(0, ...findings.map((f) => pathLabel(f).length));
  const codeWidth = Math.max(0, ...findings.map((f) => f.code.length));
  const lines: string[] = [];
  for (const finding of findings) {
    const words = findingWords(finding, context);
    lines.push(`  ${pathLabel(finding).padEnd(pathWidth)}  ${finding.code.padEnd(codeWidth)}  ${words.message}`);
    if (words.hint !== undefined) lines.push(`      ${words.hint}`);
  }
  return lines;
}

function noticeRows(notices: readonly NotVerifiedNotice[]): string[] {
  const pathed = notices.filter((n) => n.path !== undefined);
  const pathWidth = Math.max(0, ...pathed.map((n) => display(n.path ?? "").length));
  const codeWidth = Math.max(0, ...notices.map((n) => n.code.length));
  return notices.map((n) =>
    n.path === undefined
      ? `  ${n.code.padEnd(codeWidth)}  ${noticeWords(n)}`
      : `  ${display(n.path).padEnd(pathWidth)}  ${n.code.padEnd(codeWidth)}  ${noticeWords(n)}`,
  );
}

/** The report of a validated project (stdout), with or without errors. */
export function renderValidation(result: Validated): string {
  const context: WordingContext = {
    ...(result.projectVersion === undefined ? {} : { projectVersion: result.projectVersion }),
    ...(result.bundledVersion === undefined ? {} : { bundledVersion: result.bundledVersion }),
  };
  const errors = result.findings.filter((f) => f.severity === "error");
  const warnings = result.findings.filter((f) => f.severity === "warning");
  const lines = [`Project root: ${display(result.root)}`];
  if (errors.length > 0) lines.push("Errors:", ...findingRows(errors, context));
  if (warnings.length > 0) lines.push("Warnings:", ...findingRows(warnings, context));
  if (result.notVerified.length > 0) lines.push("Not verified:", ...noticeRows(result.notVerified));
  const c = result.counts;
  lines.push(
    "Summary:",
    `  Errors: ${c.errors}`,
    `  Warnings: ${c.warnings}`,
    `  Not verified: ${c.notVerified}`,
    `  Recorded resources intact: ${c.intact}`,
    `  Recorded templates edited: ${c.templatesEdited}`,
    `  Present but not managed: ${c.presentNotManaged}`,
    c.errors === 0 ? "No errors found." : `${c.errors} error(s) found.`,
  );
  if (c.notVerified > 0) lines.push(`${c.notVerified} check(s) could not be performed.`);
  lines.push(result.recordsExamined ? VALIDATION_STATEMENT_WITH_RECORDS : VALIDATION_STATEMENT);
  return `${lines.join("\n")}\n`;
}

/** The message of the operational failure for a project with errors (stderr, exit 1). */
export function errorsMessage(result: Validated): string {
  return `validation found ${result.counts.errors} error(s)`;
}

export const NOT_INITIALIZED_MESSAGE =
  'the working directory is not an initialized RDD project. Run "rdd init" to start a new project, or "rdd adopt" to attach an existing one.';

export const INTERRUPTED_MESSAGE = "validation was interrupted";
