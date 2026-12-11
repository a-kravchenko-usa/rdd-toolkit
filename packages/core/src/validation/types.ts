import type { MethodologyLocation, ResourceKind } from "@rdd-toolkit/methodology";
import type { UnverifiableReason } from "../initialization/adoption-types.js";
import type { IntegrationSource } from "../initialization/types.js";
import type { ContractId } from "../records/documents.js";

// The public types of structural validation (Story 006). Core returns structured findings; it
// words nothing and prints nothing. The CLI words messages and hints from these results.

/** Errors fail the command; warnings never change the exit code. */
export type ValidationSeverity = "error" | "warning";

export type ValidationFindingCode =
  | "manifest-unusable"
  | "manifest-discrepancy"
  | "resource-missing"
  | "resource-unusable"
  | "layout-missing"
  | "layout-unusable"
  | "case-variant"
  | "resource-modified"
  | "temporary-file-present"
  /** Story v2/006: informational record-contract warnings, always `warning`, never an error. */
  | "record-missing"
  | "record-unreadable"
  | "record-invalid"
  | "record-ambiguous";

/** A check that was not performed, or not performed in full. It has no severity: it is a limitation of the check, not a property of the project. */
export type NotVerifiedCode =
  | "version-not-bundled"
  | "integration-not-registered"
  | "layout-rules-unsupported"
  | "manifest-unavailable"
  | "resource-not-examined"
  | "layout-rule-collision";

export type ValidationCheck = "recorded-resources" | "bundle-comparison" | "expected-resources" | "knowledge-layout" | "temporary-files";

/** The fixed order of the checks, used to order notices that share a path and a code. */
export const VALIDATION_CHECKS: readonly ValidationCheck[] = [
  "recorded-resources",
  "bundle-comparison",
  "expected-resources",
  "knowledge-layout",
  "temporary-files",
];

/** How a manifest record differs from the methodology (or the integration) it names. */
export type ManifestDiscrepancy = "not-in-methodology" | "differs-from-methodology" | "not-in-integration" | "differs-from-integration";

export type ValidationReason =
  | UnverifiableReason
  /** The reason text of an unusable manifest (the text `rdd init` gives), without any command-specific wording. */
  | { kind: "manifest"; text: string }
  | { kind: "discrepancy"; discrepancy: ManifestDiscrepancy };

export interface ValidationFinding {
  readonly severity: ValidationSeverity;
  readonly code: ValidationFindingCode;
  /** Project-relative, `/` separators. A directory is not marked here; the caller adds the trailing slash. */
  readonly path: string;
  readonly type?: "file" | "directory";
  readonly kind?: ResourceKind;
  /** The identifier of the integration whose record or contribution this concerns. */
  readonly integration?: string;
  readonly reason?: ValidationReason;
  /** For a `record-*` warning: the contract concerned (`C1` to `C9`). */
  readonly contract?: ContractId;
  /**
   * For a `record-*` warning: a contracted constant (a stage or field label), a registry identifier that matched
   * the grammar, or a row position. Never document text.
   */
  readonly label?: string;
}

export interface NotVerifiedNotice {
  readonly code: NotVerifiedCode;
  readonly check: ValidationCheck;
  readonly path?: string;
  readonly projectVersion?: string;
  readonly bundledVersion?: string;
  readonly integration?: string;
  /** For `layout-rule-collision`: the resolved names that collide, in code-unit order. */
  readonly names?: readonly string[];
}

export interface ValidationCounts {
  readonly errors: number;
  readonly warnings: number;
  readonly notVerified: number;
  /** Recorded resources that matched their record. */
  readonly intact: number;
  /** Recorded templates that differ from their record: expected, never a finding. */
  readonly templatesEdited: number;
  /** Expected resources that are present, readable and not recorded. */
  readonly presentNotManaged: number;
}

/** What the caller asks for. `root` must be the canonical absolute project root (see `resolveWorkingDirectory`). */
export interface ValidationRequest {
  root: string;
  signal?: AbortSignal;
  /**
   * One source for every registered integration. They define the examinable resource paths, so
   * the project's manifest can never widen what validation touches; a source is used for
   * comparison only when its id is recorded and the methodology versions are equal.
   */
  integrationSources?: readonly IntegrationSource[];
  /** Test seam: the methodology to compare with. Default: the bundled copy. */
  methodology?: MethodologyLocation;
  /** Test seam: the structural rule catalog. Default: the shipped one. Always validated before use. */
  structureRules?: unknown;
  /**
   * Test seam: the record contract catalog. Default: the shipped one. An empty catalog disables the layer; a
   * malformed one makes the record step fail inside its containment (Story v2/006, FR-025).
   */
  recordContracts?: unknown;
}

export type ValidationResult =
  | { status: "not-initialized"; root: string }
  | {
      status: "validated";
      root: string;
      /** The manifest's methodology version. Absent only when the manifest could not be used. */
      projectVersion?: string;
      /** The bundled methodology version. Absent only when the manifest could not be used (the bundle is then not read). */
      bundledVersion?: string;
      findings: readonly ValidationFinding[];
      notVerified: readonly NotVerifiedNotice[];
      counts: ValidationCounts;
      /** `true` only when a contract set applied to the project's methodology version and the record step completed. */
      recordsExamined: boolean;
    }
  | { status: "interrupted"; root: string };
