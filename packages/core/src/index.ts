export const packageName = "@rdd-toolkit/core";

export { RddFailure, isRddFailure } from "./failure.js";
export type { FailureCategory } from "./failure.js";
export { resolveWorkingDirectory } from "./working-directory.js";
export type { ResolveWorkingDirectoryOptions } from "./working-directory.js";
export { getMethodologyVersion, listMethodologyResources, readMethodologyResource } from "./methodology.js";
export type { MethodologyResource } from "./methodology.js";
export type { MethodologyLocation } from "@rdd-toolkit/methodology";
export { adoptProject, initializeProject, readProjectManifest } from "./initialization/index.js";
export type {
  AdoptionBlocking,
  AdoptionFileEntry,
  AdoptionFileState,
  AdoptionInspection,
  AdoptionManifestConflict,
  AdoptionPathEntry,
  AdoptionPathState,
  AdoptionRequest,
  AdoptionResult,
  ConflictReason,
  InitializationConflict,
  InitializationIntegration,
  InitializationLeftover,
  InitializationPlanEntry,
  InitializationRequest,
  InitializationResult,
  InstallableResource,
  IntegrationContribution,
  IntegrationPaths,
  IntegrationSource,
  ProjectManifestReading,
  UnverifiableReason,
} from "./initialization/index.js";
export { PROJECT_DIRECTORIES, PROJECT_MANIFEST_PATH, isIntegrationId } from "@rdd-toolkit/schemas";
export { isValidLogicalPath } from "@rdd-toolkit/methodology";
export type { ResourceKind } from "@rdd-toolkit/methodology";
export { validateProject } from "./validation/index.js";
export type {
  ManifestDiscrepancy,
  NotVerifiedCode,
  NotVerifiedNotice,
  ValidationCheck,
  ValidationCounts,
  ValidationFinding,
  ValidationFindingCode,
  ValidationReason,
  ValidationRequest,
  ValidationResult,
  ValidationSeverity,
} from "./validation/index.js";
export { updateProject } from "./update/index.js";
/** Where a confirmed update keeps its coordination state (a stable contract, spec FR-015): reported to the user, never written by callers. */
export { UPDATE_LOCK_PATH as COORDINATION_STATE_PATH } from "./initialization/project-file-system.js";
export type {
  AdmittedTargets,
  ChangedList,
  LockRunState,
  PlanAction,
  PlanCounts,
  PlanDirectory,
  PlanEntry,
  PlanReason,
  PlanReport,
  PlanRole,
  RunState,
  TargetFile,
  TargetOrigin,
  UpdateRequest,
  UpdateResult,
} from "./update/index.js";
