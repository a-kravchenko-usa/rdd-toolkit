import type { MethodologyLocation, ResourceKind } from "@rdd-toolkit/methodology";

/**
 * An integration selected by the user (an agent adapter, in a later Story). Its directories and
 * files enter the same plan, preview, conflict rules, write safety and manifest as the core
 * resources, attributed to its identifier. Paths are project-relative.
 */
export interface InitializationIntegration {
  /** Lowercase kebab-case identifier. */
  id: string;
  /** Directories it needs. Every ancestor of one of its paths must be a project directory or one of these. */
  directories: readonly string[];
  files: readonly { path: string; kind: ResourceKind; content: Uint8Array }[];
}

/** A methodology resource as Core verified and read it. Handed to an integration source; the bytes are the source's own copy. */
export interface InstallableResource {
  readonly path: string;
  readonly kind: ResourceKind;
  readonly bytes: Uint8Array;
}

/** What an integration source contributes: the same shape as `InitializationIntegration` without its id. */
export interface IntegrationContribution {
  directories: readonly string[];
  files: readonly { path: string; kind: ResourceKind; content: Uint8Array }[];
}

/**
 * An integration whose contribution is computed from Core's verified read of the methodology
 * (an agent adapter, in Story 004). Core knows nothing about what the source is: the
 * contribution takes part in planning, preview, conflict rules, write safety and the manifest
 * exactly like an `InitializationIntegration`, attributed to `id`. `contribute` is pure and
 * runs no process. An operational `RddFailure` it throws propagates unchanged and precedes any
 * write; anything else it throws is a programming error.
 */
export interface IntegrationSource {
  /** Lowercase kebab-case identifier. */
  id: string;
  contribute(resources: readonly InstallableResource[]): IntegrationContribution;
  /**
   * Optional (Story v3/002, plan §3.2): the project directory to which this source copies the bundled skills unchanged, as
   * `<skillsRoot>/<name>/<file>`. A methodology update admits a contributed skill at such a path, with the bundled bytes and only
   * those. Initialization, adoption and validation ignore it.
   */
  skillsRoot?: string;
  /**
   * Optional and pure (Story 007, plan PD-1): whether a file of this source's own contribution, one
   * that is not a bundled methodology resource, may be written by an update. It can only narrow:
   * Core applies every global restriction first and never admits a skill through it. A source
   * without it contributes no admissible file of its own. Initialization, adoption and validation
   * ignore it.
   */
  admits?(path: string, kind: ResourceKind): boolean;
}

/** What the caller asks for. `root` must be the canonical absolute project root (see `resolveWorkingDirectory`). */
export interface InitializationRequest {
  /** Canonical absolute project root. */
  root: string;
  /** The Toolkit version recorded in the manifest. Supplied by the caller: Core reads no package.json. */
  toolkitVersion: string;
  /** Plan and report only; write nothing. */
  dryRun?: boolean;
  /**
   * Register the first version when this turns out to be a new empty project (Story v2/013). `created`
   * is the calendar day (`YYYY-MM-DD`) a new Version Control Hub records, supplied by the caller: Core
   * reads no clock. Without it, initialization never examines or creates a version.
   */
  initialVersion?: { readonly created: string };
  /** The integrations the user selected. The shipped CLI passes none. */
  integrations?: readonly InitializationIntegration[];
  /**
   * Integrations resolved from the verified methodology read, after the manifest check (so a
   * project that is already initialized neither reads the methodology nor calls a source).
   * Identifiers must be unique across `integrations` and `integrationSources`.
   */
  integrationSources?: readonly IntegrationSource[];
  /** Cooperative interruption: checked before every step up to the manifest's publication, and never after it. */
  signal?: AbortSignal;
  /** Where the bundled methodology is read from. Defaults to the bundled copy; tests supply fixtures. */
  methodology?: MethodologyLocation;
}

export type ConflictReason = "different-content" | "symbolic" | "wrong-type" | "case-variant" | "cannot-examine" | "incomplete-initial-version";

export interface InitializationConflict {
  reason: ConflictReason;
  /** The existing name for `case-variant` (when known); the error code for `cannot-examine`. */
  detail?: string;
}

export interface InitializationPlanEntry {
  /** Project-relative, `/` separators. */
  path: string;
  type: "directory" | "file";
  action: "create" | "unchanged" | "conflict";
  /** Present only when `action` is `conflict`. */
  conflict?: InitializationConflict;
  /** The identifier of the integration that contributes this entry; absent for core entries. */
  integration?: string;
}

/**
 * What completing an integration does about one path (Story v3/002, plan §3.1). For a file the integration does not record:
 * `create` it, `record` it as it is, or `conflict`. For a file the integration records: `recorded` (as recorded), `missing` or
 * `changed`, and in none of the three is anything written. A directory is only ever `create` or `conflict`.
 */
export type CompletionAction = "create" | "record" | "recorded" | "missing" | "changed" | "conflict";

export interface CompletionEntry {
  /** Project-relative, `/` separators. */
  path: string;
  type: "directory" | "file";
  action: CompletionAction;
  /** Present only when `action` is `conflict` and the reason is known at this path. */
  conflict?: InitializationConflict;
  integration: string;
}

/** Why integrations were not added or completed. In every case nothing was changed. */
export type CompletionRefusal =
  | { kind: "methodology-version"; relation: "earlier" | "later"; projectVersion: string; bundledVersion: string }
  /** The manifest records, for a selected integration, a file the integration does not install as recorded. */
  | { kind: "record"; problems: readonly { integration: string; path: string; problem: "not-contributed" | "differs" }[] }
  /** A path a selected integration installs is recorded for another owner; `owner` is `null` for the methodology's own resources. */
  | { kind: "owned"; problems: readonly { integration: string; path: string; owner: string | null }[] }
  | { kind: "conflicts"; plan: readonly CompletionEntry[] }
  | { kind: "exclusivity"; reason: { kind: "present"; name: string } | { kind: "unavailable"; code: string } };

/** A recorded file that is not as recorded. It is reported and left alone. */
export interface NotRepairedFile {
  path: string;
  integration: string;
  state: "missing" | "changed";
}

/** A temporary file this run created and could not safely remove. */
export interface InitializationLeftover {
  /** Project-relative path of the temporary file. */
  path: string;
  reason: string;
}

/** Maps a label (as in `created` and `unchanged`; a directory ends in `/`) to the identifier of the integration that contributes it. Core entries are absent. */
export type IntegrationPaths = Readonly<Record<string, string>>;

export type InitializationResult =
  /** A valid manifest exists and no integration was selected. Nothing else was examined and nothing was changed. */
  | { status: "already-initialized"; root: string; methodologyVersion: string }
  /** A dry run of adding or completing integrations. Conflicts, if any, are in the plan. */
  | { status: "completion-previewed"; root: string; methodologyVersion: string; plan: readonly CompletionEntry[] }
  /** Nothing in the project was changed. `leftovers` is present only when this run could not remove something of its own, such as its coordination state. */
  | { status: "completion-refused"; root: string; refusal: CompletionRefusal; leftovers?: readonly InitializationLeftover[] }
  /**
   * The selected integrations need nothing more that this operation does. When `created` and `recorded` are both empty nothing was
   * written; otherwise the manifest was replaced. `recorded` lists the files that were already present and identical.
   */
  | {
      status: "completed";
      root: string;
      methodologyVersion: string;
      created: readonly string[];
      recorded: readonly string[];
      notRepaired: readonly NotRepairedFile[];
      leftovers: readonly InitializationLeftover[];
      integrationPaths: IntegrationPaths;
    }
  /** Completing stopped before the manifest was replaced because a step failed. `created` lists what this run created. */
  | {
      status: "completion-failed";
      root: string;
      failure: { path: string; reason: string };
      created: readonly string[];
      leftovers: readonly InitializationLeftover[];
      integrationPaths: IntegrationPaths;
    }
  /** Completing stopped before the manifest was replaced because of the request's signal. */
  | {
      status: "completion-interrupted";
      root: string;
      created: readonly string[];
      leftovers: readonly InitializationLeftover[];
      integrationPaths: IntegrationPaths;
    }
  /** A dry run: the plan for the state at that moment. Conflicts, if any, are in the plan. */
  | { status: "previewed"; root: string; methodologyVersion: string; plan: readonly InitializationPlanEntry[]; initialVersion?: string }
  /** The plan contains conflicts, so nothing was changed. */
  | { status: "refused"; root: string; plan: readonly InitializationPlanEntry[] }
  /**
   * The manifest was published, so the project is initialized by this run. `created` and
   * `unchanged` are project-relative paths in path order; a directory ends in `/`. `leftovers` is normally empty.
   */
  | {
      status: "initialized";
      root: string;
      methodologyVersion: string;
      created: readonly string[];
      unchanged: readonly string[];
      leftovers: readonly InitializationLeftover[];
      integrationPaths: IntegrationPaths;
      /** The name of the first version, present only when this run registered it. */
      initialVersion?: string;
    }
  /**
   * The run stopped before publishing the manifest because a step failed. `created` lists what
   * this run created (nothing is ever deleted or rolled back). This run published no manifest.
   */
  | {
      status: "failed";
      root: string;
      failure: { path: string; reason: string };
      created: readonly string[];
      leftovers: readonly InitializationLeftover[];
      integrationPaths: IntegrationPaths;
    }
  /** The run stopped before publishing the manifest because of the request's signal. This run published no manifest. */
  | {
      status: "interrupted";
      root: string;
      created: readonly string[];
      leftovers: readonly InitializationLeftover[];
      integrationPaths: IntegrationPaths;
    };
