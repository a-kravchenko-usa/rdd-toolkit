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
  HubKind,
  MigrationHubReading,
  ParentSlice,
  RegistryCounts,
  RegistryReading,
  RegistryRow,
  StageReading,
  PartRow,
  StoryHubReading,
  SuperstoryHubReading,
  TaskProgress,
  TasksReading,
  VersionHubReading,
  VersionStoryRow,
} from "./records/documents.js";
export type { MigrationClosure, NonValueKind, SuperstoryClosure, Value } from "./records/values.js";
// The browser-safe surface (v3/005, plan-contracts §7.2): the records message, the wire and snapshot forms, the in-memory port
// and the derivation. Re-exported from `./browser.js` itself, so that the one implementation is what Node code imports too.
export { ProjectFilesError, areaToView, areaToWire, createMemoryProjectPort, deriveSnapshot, deriveSnapshotFrom, messageOf, toWire } from "./browser.js";
export type {
  AreaState,
  AreaView,
  AreaViewNode,
  DateFact,
  DeriveSnapshotOptions,
  IncompleteWire,
  PartFact,
  ProjectExaminationPort,
  ProjectFile,
  ProjectReadPort,
  ReasonClass,
  RecordsMessage,
  RegistryFact,
  Snapshot,
  StoryFact,
  SuperstoryFact,
  Term,
  VersionFact,
  WireArea,
  WireNode,
  WirePresence,
  WireType,
} from "./browser.js";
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

// The target shapes and the language table that Studio's server and the presentation package share (v3/005).
export { LANGUAGES, languageOf } from "./shared/languages.js";
export type { Language } from "./shared/languages.js";
export { ONGOING_SEGMENTS, STORIES_FOLDER, STORIES_LEVEL, STORY_FOLDER_NAME, isNestedPath, isStoryFile, targetSegments, targetWords, versionOfPath } from "./shared/targets.js";
export type { TargetKind } from "./shared/targets.js";
