import type { MethodologyLocation, ResourceKind } from "@rdd-toolkit/methodology";
import type { InitializationConflict, InitializationLeftover, IntegrationSource } from "./types.js";

/** What the caller asks for. `root` must be the canonical absolute project root (see `resolveWorkingDirectory`). */
export interface AdoptionRequest {
  /** Canonical absolute project root. */
  root: string;
  /** The Toolkit version recorded in the manifest. Supplied by the caller: Core reads no package.json. */
  toolkitVersion: string;
  /** Write the manifest when nothing blocks (D-2). Without it the run only inspects and reports. */
  confirm?: boolean;
  /** Integrations resolved from the verified methodology read, after the manifest check (the form the shipped CLI uses). */
  integrationSources?: readonly IntegrationSource[];
  /** Cooperative interruption: checked before every step up to the manifest's publication, and never after it. */
  signal?: AbortSignal;
  /** Where the bundled methodology is read from. Defaults to the bundled copy; tests supply fixtures. */
  methodology?: MethodologyLocation;
}

/**
 * Why an entry is `unverifiable` (FR-006, FR-007). Core reports structured reasons and prints
 * nothing; the caller words them. `wrong-type` means a directory or other non-file where a file
 * is expected, or a file or other non-directory where a directory is expected.
 */
export type UnverifiableReason =
  | { kind: "symbolic" }
  | { kind: "wrong-type" }
  | { kind: "case-variant"; name?: string }
  | { kind: "cannot-examine"; code: string }
  | { kind: "cannot-read"; code: string }
  /** The containing directory is itself not a verifiable directory, so nothing beneath it was examined. */
  | { kind: "parent"; path: string };

/** The state of an inspected file (FR-006). */
export type AdoptionFileState = "identical" | "customized" | "absent" | "unverifiable";

/** The state of an inspected directory or of the manifest path (FR-007). `present` is a real directory (or, for the manifest, an entry found at its path). */
export type AdoptionPathState = "present" | "absent" | "unverifiable";

/** An inspected methodology or integration file. Nothing but its path, kind, state and reason is kept: no size, checksum or bytes. */
export interface AdoptionFileEntry {
  /** Project-relative, `/` separators. */
  path: string;
  kind: ResourceKind;
  state: AdoptionFileState;
  /** Present only when `state` is `unverifiable`. */
  reason?: UnverifiableReason;
  /** The identifier of the integration that contributes this file; absent for core resources. */
  integration?: string;
}

/** An inspected directory (the three knowledge directories) or a manifest-path entry (`.rdd/`, `.rdd/manifest.json`). */
export interface AdoptionPathEntry {
  /** Project-relative, `/` separators. A directory is not marked here; the caller adds the trailing slash. */
  path: string;
  type: "directory" | "manifest";
  state: AdoptionPathState;
  /** Present only when `state` is `unverifiable`. */
  reason?: UnverifiableReason;
}

/** A path that prevents safely creating the manifest (FR-008 item 1), in the vocabulary of an initialization conflict. */
export interface AdoptionManifestConflict {
  path: string;
  type: "directory" | "file";
  conflict: InitializationConflict;
  /** True when something exists at the manifest path although the examination found none (a concurrent run published it). */
  appeared?: true;
}

export type AdoptionBlocking =
  /** Item 1: `.rdd` or `.rdd/manifest.json` cannot be used to create the manifest. */
  | { kind: "manifest-path"; conflicts: readonly AdoptionManifestConflict[] }
  /** Item 2 (D-1): no `governing` resource is identical. `noneFound` is true when every `governing` resource is absent. */
  | { kind: "methodology-not-recognized"; noneFound: boolean; governing: readonly AdoptionFileEntry[] };

export interface AdoptionInspection {
  /** The bundled methodology version the files were compared with. */
  methodologyVersion: string;
  /** The core `governing` and `template` resources, in path order. */
  resources: readonly AdoptionFileEntry[];
  /** One entry per selected integration, by id, with its files in path order. */
  integrations: readonly { id: string; files: readonly AdoptionFileEntry[] }[];
  /** `knowledge/`, `knowledge/fundamental/` and `knowledge/ongoing/`, in path order. */
  structure: readonly AdoptionPathEntry[];
  /** `.rdd` and `.rdd/manifest.json`. */
  manifestPath: readonly AdoptionPathEntry[];
  /** The blocking findings in their fixed order; empty when adoption is eligible. */
  blocking: readonly AdoptionBlocking[];
}

export type AdoptionResult =
  /** A valid manifest exists. Nothing else was examined and nothing was changed. */
  | { status: "already-initialized"; root: string; methodologyVersion: string }
  /** The report: the inspection, with or without blocking findings. Nothing was written, and no manifest was constructed. */
  | { status: "inspected"; root: string; inspection: AdoptionInspection }
  /** `confirm` with a blocking finding: nothing was written, not even `.rdd/`. */
  | { status: "refused"; root: string; inspection: AdoptionInspection }
  /** The manifest was published, so the project is adopted by this run. `created` is in path order; a directory ends in `/`. */
  | {
      status: "adopted";
      root: string;
      inspection: AdoptionInspection;
      created: readonly string[];
      leftovers: readonly InitializationLeftover[];
    }
  /** The run stopped before publishing the manifest because a step failed. This run published no manifest. */
  | {
      status: "failed";
      root: string;
      failure: { path: string; reason: string };
      created: readonly string[];
      leftovers: readonly InitializationLeftover[];
    }
  /** The run stopped before publishing the manifest because of the request's signal. This run published no manifest. */
  | { status: "interrupted"; root: string; confirm: boolean; created: readonly string[]; leftovers: readonly InitializationLeftover[] };
