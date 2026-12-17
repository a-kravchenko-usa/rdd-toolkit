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
  CompletionAction,
  CompletionEntry,
  CompletionRefusal,
  NotRepairedFile,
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
export { readProjectRecords } from "./records/project.js";
export type { ProjectRecords, ProjectRecordsRequest, RecordIssue, RecordsRead, StoryRecords, VersionRecords } from "./records/project.js";
export type {
  ContractId,
  DocumentIssue,
  MigrationHubReading,
  ParentSlice,
  RegistryCounts,
  RegistryReading,
  RegistryRow,
  StageReading,
  StoryHubReading,
  TaskProgress,
  TasksReading,
  VersionHubReading,
  VersionStoryRow,
} from "./records/documents.js";
export type { MigrationClosure, NonValueKind, Value } from "./records/values.js";
export { updateProject } from "./update/index.js";
/** Where a confirmed update keeps its coordination state (a stable contract, spec FR-015): reported to the user, never written by callers. */
export { UPDATE_LOCK_PATH as COORDINATION_STATE_PATH, STUDIO_LOCK_PATH } from "./initialization/project-file-system.js";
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
export { openProjectObservation } from "./observation/index.js";
export type {
  AreaExamination,
  AreaPresence,
  DirectoryIdentity,
  DirectoryReexamination,
  ExaminationOptions,
  IncompleteMarker,
  ObservationLimits,
  ObservedNode,
  ObservedType,
  ProjectObservation,
  ReexaminationOptions,
  RootCheck,
  RootWatchHandlers,
} from "./observation/index.js";
export { DEFAULT_OBSERVATION_LIMITS } from "./observation/index.js";
export { createProjectDocuments, isDocumentTemporaryName, DOCUMENT_TEMPORARY_NAME } from "./documents/access.js";
export { LOCAL_SETTINGS_PATH, TOOLKIT_STATE_DIRECTORY } from "./initialization/project-file-system.js";
export type {
  CreateResult,
  DocumentSeams,
  ExactProbeResult,
  ExactRead,
  ExactReadResult,
  HoldPoint,
  HoldResult,
  ListingCache,
  ObjectFingerprint,
  ObjectIdentity,
  PendingDocumentTemporary,
  ProjectDocuments,
  ProjectDocumentsOptions,
  ReadOnlyReason,
  ReplaceResult,
  WriteStep,
} from "./documents/access.js";
