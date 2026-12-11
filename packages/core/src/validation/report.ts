import { VALIDATION_CHECKS } from "./types.js";
import type { NotVerifiedNotice, ValidationCounts, ValidationFinding, ValidationResult } from "./types.js";

const compare = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

/** Findings: by path, then code. Deterministic and independent of the order the filesystem lists entries. */
function orderFindings(findings: readonly ValidationFinding[]): ValidationFinding[] {
  return [...findings].sort((a, b) => compare(a.path, b.path) || compare(a.code, b.code) || compare(a.severity, b.severity));
}

/** Notices: pathless first, then by path, then code, then the fixed order of the checks, then the integration id. */
function orderNotices(notices: readonly NotVerifiedNotice[]): NotVerifiedNotice[] {
  return [...notices].sort(
    (a, b) =>
      (a.path === undefined ? 0 : 1) - (b.path === undefined ? 0 : 1) ||
      compare(a.path ?? "", b.path ?? "") ||
      compare(a.code, b.code) ||
      VALIDATION_CHECKS.indexOf(a.check) - VALIDATION_CHECKS.indexOf(b.check) ||
      compare(a.integration ?? "", b.integration ?? ""),
  );
}

export interface Tally {
  intact: number;
  templatesEdited: number;
  presentNotManaged: number;
}

export function validatedResult(
  root: string,
  versions: { projectVersion?: string; bundledVersion?: string },
  findings: readonly ValidationFinding[],
  notices: readonly NotVerifiedNotice[],
  tally: Tally,
  recordsExamined = false,
): ValidationResult {
  const counts: ValidationCounts = {
    errors: findings.filter((f) => f.severity === "error").length,
    warnings: findings.filter((f) => f.severity === "warning").length,
    notVerified: notices.length,
    intact: tally.intact,
    templatesEdited: tally.templatesEdited,
    presentNotManaged: tally.presentNotManaged,
  };
  return {
    status: "validated",
    root,
    ...(versions.projectVersion === undefined ? {} : { projectVersion: versions.projectVersion }),
    ...(versions.bundledVersion === undefined ? {} : { bundledVersion: versions.bundledVersion }),
    findings: orderFindings(findings),
    notVerified: orderNotices(notices),
    counts,
    recordsExamined,
  };
}
