import type { UnverifiableReason } from "../initialization/adoption-types.js";
import type { PlanAction, PlanReason, PlanRole } from "./types.js";

// The ordered decision rules of the update (spec BR-3). Pure and total: every combination of
// record, role, target and entry state matches exactly one rule (BR-12), and a combination that
// reaches no rule is a programming error, never a guess.

/** What the manifest records at a path, with its role. */
export interface Recorded {
  readonly role: PlanRole;
  readonly size: number;
  readonly sha256: string;
}

/** What the target offers at a path, with its role. */
export interface Target {
  readonly role: PlanRole;
  readonly size: number;
  readonly sha256: string;
}

/** The examined entry (S). */
export type EntryState =
  /** Nothing exists, there is no case-only variant, and the parent chain is absent or verifiable. */
  | { readonly kind: "absent" }
  /** A readable regular file; `equalsTarget` and `equalsRecord` are byte equality, decided by size first. */
  | { readonly kind: "file"; readonly equalsTarget: boolean; readonly equalsRecord: boolean }
  /** A link, a non-file, a case-only variant, an unexaminable or unreadable entry, or an unverifiable parent. */
  | { readonly kind: "unverifiable"; readonly detail: UnverifiableReason };

export interface Decision {
  readonly action: PlanAction;
  readonly reason: PlanReason;
}

const sameRole = (a: PlanRole, b: PlanRole): boolean => a.owner === b.owner && a.kind === b.kind;

/**
 * Rule 0 (`retire`) is decided by the caller, which knows whether the path is in the target. For a
 * path in the target, the rules 1 to 10 of BR-3 apply in order and the first that matches decides.
 */
export function decide(input: { readonly recorded: Recorded | undefined; readonly target: Target; readonly state: EntryState }): Decision {
  const { recorded, target, state } = input;
  // 1. Nothing at the path: create it, whether it was recorded or not.
  if (state.kind === "absent") return { action: "create", reason: { kind: "absent" } };
  // 2. The file already equals the target: it is newly verified, with the target's role.
  if (state.kind === "file" && state.equalsTarget) return { action: "current", reason: { kind: "equals-target" } };

  if (recorded === undefined) {
    // 10. Not recorded: a different file or an entry that cannot be verified stays, unmanaged.
    if (state.kind === "file") return { action: "leave", reason: { kind: "unrecorded-differs" } };
    return { action: "leave", reason: { kind: "unrecorded-unverifiable", detail: state.detail } };
  }

  if (!sameRole(recorded.role, target.role)) {
    // 3. The role changes and the file is unmodified: replace it, recording the target's role.
    if (state.kind === "file" && state.equalsRecord) return { action: "replace", reason: { kind: "role-changed-unmodified", from: recorded.role, to: target.role } };
    // 4. The role changes and the file is modified or unverifiable: the user's edit is never decided by either role.
    return {
      action: "conflict",
      reason: state.kind === "unverifiable" ? { kind: "role-changed", from: recorded.role, to: target.role, detail: state.detail } : { kind: "role-changed", from: recorded.role, to: target.role },
    };
  }

  const targetEqualsRecord = target.size === recorded.size && target.sha256 === recorded.sha256;
  // 5. The role is unchanged and the file equals its record (so the target differs from the record, by rule 2): replace it.
  if (state.kind === "file" && state.equalsRecord) return { action: "replace", reason: { kind: "unmodified" } };
  // 6. The methodology file did not change: the existing baseline record is kept, and nothing is claimed about the file.
  if (targetEqualsRecord) {
    return state.kind === "file" ? { action: "keep", reason: { kind: "kept-differs" } } : { action: "keep", reason: { kind: "kept-unverifiable", detail: state.detail } };
  }
  // 9. The file must be replaced but the entry cannot be verified as a regular file.
  if (state.kind === "unverifiable") return { action: "conflict", reason: { kind: "cannot-replace", detail: state.detail } };
  // 7 and 8. The user's file and the methodology file both changed: a template is the user's, anything else is a conflict.
  if (recorded.role.kind === "template") return { action: "leave", reason: { kind: "customized-template" } };
  return { action: "conflict", reason: { kind: "modified" } };
}
