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

/** A temporary file this run created and could not safely remove. */
export interface InitializationLeftover {
  /** Project-relative path of the temporary file. */
  path: string;
  reason: string;
}

/** Maps a label (as in `created` and `unchanged`; a directory ends in `/`) to the identifier of the integration that contributes it. Core entries are absent. */
export type IntegrationPaths = Readonly<Record<string, string>>;

export type InitializationResult =
  /** A valid manifest exists. Nothing else was examined and nothing was changed. */
  | { status: "already-initialized"; root: string; methodologyVersion: string }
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
