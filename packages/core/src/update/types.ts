import type { MethodologyLocation, ResourceKind } from "@rdd-toolkit/methodology";
import type { UnverifiableReason } from "../initialization/adoption-types.js";
import type { InitializationLeftover, IntegrationSource } from "../initialization/types.js";
import type { ValidationReason } from "../validation/types.js";

// The public types of the methodology update (Story 007). Core returns structured results; it
// words nothing and prints nothing. The CLI words messages from these results.

/** What the caller asks for. `root` must be the canonical absolute project root (see `resolveWorkingDirectory`). */
export interface UpdateRequest {
  /** Canonical absolute project root. */
  root: string;
  /** The Toolkit version the resulting manifest records. Supplied by the caller: Core reads no package.json. */
  toolkitVersion: string;
  /** The plan identifier of the reviewed plan (64 lowercase hexadecimal characters). Without it the run is a preview. */
  confirm?: string;
  /** One source for every registered integration. Only the sources of the integrations the manifest records are used. */
  integrationSources?: readonly IntegrationSource[];
  /** Cooperative interruption. */
  signal?: AbortSignal;
  /** Where the bundled methodology is read from. Defaults to the bundled copy; tests supply fixtures. */
  methodology?: MethodologyLocation;
  /** The accepted update location sets (identities). Defaults to the methodology package's list; tests supply fixtures. The shipped CLI never passes it. */
  acceptedLocationSets?: readonly string[];
}

/** Where a target file comes from. */
export type TargetOrigin =
  /** A `governing` or `template` resource of the bundled methodology, written at the project root. */
  | "core"
  /** A file an integration contributes at the path and with the bytes of a bundled resource. */
  | "bundle"
  /** A file only the integration contributes, admitted by its own rule. */
  | "adapter";

/** One admitted location with the bytes the update would write there. */
export interface TargetFile {
  readonly path: string;
  readonly kind: ResourceKind;
  readonly bytes: Uint8Array;
  readonly origin: TargetOrigin;
  /** The integration that contributes it; absent for a core file. */
  readonly integration?: string;
}

/** The locations an update may read and write, after admission (plan PD-1, PD-2). */
export interface AdmittedTargets {
  /** The core files, sorted by path. */
  readonly core: readonly TargetFile[];
  /** One entry per recorded integration that has a source, sorted by id. */
  readonly integrations: ReadonlyArray<{ readonly id: string; readonly directories: readonly string[]; readonly files: readonly TargetFile[] }>;
}

/** What became of the coordination state of a run. */
export type LockRunState =
  /** The run did not publish it (a preview, a run that ended before it, or one that was refused). */
  | { readonly status: "not-taken" }
  | { readonly status: "released" }
  /** Something other than the state the run published was at the name: it was left in place. */
  | { readonly status: "changed" }
  /** Nothing was at the name when the run released it: someone removed it during the run. */
  | { readonly status: "vanished" }
  /** It could not be removed and remains; `code` is the operating-system error code. */
  | { readonly status: "left"; readonly code: string };

/** What a confirmed run left behind or cleaned up, carried by every status reached after it attempted its coordination state. */
export interface RunState {
  readonly lock: LockRunState;
  /** Temporary files this run created and could not remove. */
  readonly leftovers: readonly InitializationLeftover[];
}

interface RunStated {
  readonly runState?: RunState;
}

/**
 * The outcome of an update run that did not throw. Operational failures before any run state
 * exists throw `RddFailure("operational", …)` as the other Core operations do.
 */
export type UpdateResult = (
  /** `.rdd` or the manifest does not exist (and has no case-only variant). */
  | { readonly status: "not-initialized"; readonly root: string }
  /**
   * Something exists at `.rdd` or the manifest path, but it cannot be used (the manifest is invalid, or `.rdd` is not a
   * real directory). `reason` is structured; the CLI words it as `rdd init` does ("existing project manifest … is invalid").
   */
  | { readonly status: "manifest-unusable"; readonly root: string; readonly path: string; readonly reason: ValidationReason }
  /** The recorded and bundled methodology versions are equal. `lockObserved` names the coordination state that the one `.rdd/` listing showed, if any. */
  | { readonly status: "up-to-date"; readonly root: string; readonly version: string; readonly lockObserved?: string }
  /** The project records a later methodology version than the one bundled. */
  | { readonly status: "downgrade-refused"; readonly root: string; readonly projectVersion: string; readonly bundledVersion: string }
  /** The manifest records an integration for which no source is registered, and the project's version is earlier. */
  | { readonly status: "integration-unregistered"; readonly root: string; readonly integration: string }
  /** The run was interrupted. After the application began, `changed` lists what this run had changed (no manifest was written). */
  | { readonly status: "interrupted"; readonly root: string; readonly changed?: ChangedList }
  /** The plan has no conflict. Without a confirmation this is the preview; `identifier` is the plan identifier to confirm. */
  | ({ readonly status: "previewed"; readonly identifier: string } & PlanReport)
  /** The plan has at least one conflict: nothing can be confirmed. `conflicts` are the entries whose action is `conflict`. */
  | ({ readonly status: "refused"; readonly conflicts: readonly PlanEntry[] } & PlanReport)
  /** A confirmed run whose plan, made under exclusivity, has no conflict but differs from the reviewed one. */
  | { readonly status: "plan-differs"; readonly root: string }
  /** A confirmed run could not establish exclusivity: the coordination state exists (`present`, with its name), or could not be created (`unavailable`). */
  | { readonly status: "exclusivity-refused"; readonly root: string; readonly reason: { readonly kind: "present"; readonly name: string } | { readonly kind: "unavailable"; readonly code: string } }
  /** An operational failure of a confirmed run after its coordination state was attempted, so that the run state can be reported. */
  | { readonly status: "operational-failure"; readonly root: string; readonly message: string }
  /** The reviewed plan was applied and the manifest replaced (the commit point). `changed` lists what this run changed. Leftovers are in `runState`. */
  | ({ readonly status: "updated"; readonly identifier: string; readonly changed: ChangedList } & PlanReport)
  /** The application failed before the commit point at `failure.path`; `changed` lists what this run had changed and no manifest was written. */
  | { readonly status: "failed"; readonly root: string; readonly failure: { readonly path: string; readonly reason: string }; readonly changed: ChangedList }
) & RunStated;

/** What an application changed in the project, in the order it did so (the manifest is not listed: it is the commit point). */
export interface ChangedList {
  /** Directories this run created, parents first. */
  readonly directories: readonly string[];
  /** Files this run replaced, in path order. */
  readonly replaced: readonly string[];
  /** Files this run created, in path order. */
  readonly created: readonly string[];
}

/** The owner of a file (`core` or an integration id) and its kind. A change of either between the record and the target is a role transition (BR-11). */
export interface PlanRole {
  readonly owner: string;
  readonly kind: ResourceKind;
}

/** What an update does at one path (FR-005). */
export type PlanAction = "replace" | "create" | "current" | "keep" | "leave" | "retire" | "conflict";

/** Why an entry has its action: structured, worded by the CLI; the reason class that the plan identifier binds. */
export type PlanReason =
  /** `replace`: the file equals its record; the bundled file differs. */
  | { readonly kind: "unmodified" }
  /** `replace`: the file equals its record; its role changes. */
  | { readonly kind: "role-changed-unmodified"; readonly from: PlanRole; readonly to: PlanRole }
  /** `create`: nothing exists at the path. */
  | { readonly kind: "absent" }
  /** `current`: the file already equals the bundled file. */
  | { readonly kind: "equals-target" }
  /** `keep`: the file differs from its record; the methodology file did not change. */
  | { readonly kind: "kept-differs" }
  /** `keep`: the entry cannot be verified as a regular file; the methodology file did not change. */
  | { readonly kind: "kept-unverifiable"; readonly detail: UnverifiableReason }
  /** `leave`: a recorded template that the user changed, and the bundled template changed too. */
  | { readonly kind: "customized-template" }
  /** `leave`: not recorded, and the file differs from the bundled file. */
  | { readonly kind: "unrecorded-differs" }
  /** `leave`: not recorded, and the entry cannot be verified. */
  | { readonly kind: "unrecorded-unverifiable"; readonly detail: UnverifiableReason }
  /** `retire`: a recorded path that the target does not contain. */
  | { readonly kind: "retired" }
  /** `conflict`: a governing document or skill that the user changed and the methodology changed too. */
  | { readonly kind: "modified" }
  /** `conflict`: the role changes and the file is not equal to its record or to the target (`detail` when it cannot be verified). */
  | { readonly kind: "role-changed"; readonly from: PlanRole; readonly to: PlanRole; readonly detail?: UnverifiableReason }
  /** `conflict`: the file must be replaced but the entry cannot be verified as a regular file. */
  | { readonly kind: "cannot-replace"; readonly detail: UnverifiableReason };

/** One planned path. */
export interface PlanEntry {
  /** Project-relative, `/` separators. */
  readonly path: string;
  /** The target kind, or the recorded kind for a `retire` entry. */
  readonly kind: ResourceKind;
  /** `recorded` for a `retire` entry, which is not in the target. */
  readonly origin: TargetOrigin | "recorded";
  /** The integration that contributes the target file (or that records a retired one); absent for core. */
  readonly integration?: string;
  readonly action: PlanAction;
  readonly reason: PlanReason;
  /** The permission bits (`mode & 0o7777`) and whether the file has other hard links; present for `replace`. */
  readonly replacement?: { readonly mode: number; readonly otherLinks: boolean };
}

/** A directory the plan creates, and the first file (in path order) that needs it. */
export interface PlanDirectory {
  readonly path: string;
  readonly neededFor: string;
  /** Whether its parent exists now or is created by this plan. */
  readonly parent: "exists" | "created-by-this-plan";
}

export type PlanCounts = Readonly<Record<PlanAction, number>> & { readonly directories: number };

/** What the preview and the refusal show. */
export interface PlanReport {
  readonly root: string;
  readonly projectVersion: string;
  readonly bundledVersion: string;
  /** In code-unit path order. */
  readonly entries: readonly PlanEntry[];
  readonly directories: readonly PlanDirectory[];
  readonly counts: PlanCounts;
  /** Whether any file is replaced: the preview then states the consequences of a replacement. */
  readonly replacements: boolean;
  /** The coordination state that the one `.rdd/` listing showed (the exact name, or a name differing only by letter case), if any. */
  readonly lockObserved?: string;
}
