import type { EntryExamination } from "../initialization/entry-examination.js";
import type { UnverifiableReason } from "../initialization/adoption-types.js";
import type { ValidationFinding } from "./types.js";

/** The structured reason of an examination problem: the vocabulary of the adoption report. */
export function reasonOf(found: Extract<EntryExamination, { kind: "problem" }>): UnverifiableReason {
  switch (found.reason) {
    case "symbolic":
      return { kind: "symbolic" };
    case "wrong-type":
      return { kind: "wrong-type" };
    case "case-variant":
      return found.detail === undefined ? { kind: "case-variant" } : { kind: "case-variant", name: found.detail };
    case "cannot-examine":
      return { kind: "cannot-examine", code: found.detail ?? "UNKNOWN" };
  }
}

/**
 * The finding code for an entry that cannot be used: a name differing only by letter case is
 * `case-variant`; every other reason is the `unusable` code the caller names.
 */
export function problemCode(reason: UnverifiableReason, unusable: "resource-unusable" | "layout-unusable"): ValidationFinding["code"] {
  return reason.kind === "case-variant" ? "case-variant" : unusable;
}
