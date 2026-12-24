/**
 * The browser-safe entry `@rdd-toolkit/core/browser` (v3/005, plan-contracts §7.2, D-6): Core's record reading, manifest gate,
 * observation walker, records message and snapshot derivation, over a read port, with nothing that reaches the filesystem, the
 * clock or a `node:` module. It is the one implementation: Studio's server and the CLI keep importing `"."`, which re-exports the
 * same bindings and adds the filesystem bindings.
 *
 * Specifiers. Shipped modules may name another workspace only by its bare name (the distribution refuses subpaths), so these
 * modules import `@rdd-toolkit/methodology` and `@rdd-toolkit/schemas` as Node code does. Their browser-safe closure is defined with
 * `@rdd-toolkit/methodology` resolved to `@rdd-toolkit/methodology/records`, which exports every binding they use; a guard
 * (`test/browser-entry.test.ts`) holds both. The compilation into the presentation package applies the same resolution.
 */

export { RECORD_READ_BOUND, readProjectRecordsWith, readRecords } from "./records/read.js";
export type { HubProblem, ProjectRecords, RecordIssue, RecordsRead, StoryRecords, VersionRecords } from "./records/read.js";
export { hubKindOf, readMigrationHub, readRegistry, readStoryHub, readSuperstoryHub, readTasks, readVersionHub } from "./records/documents.js";
export type {
  ContractId,
  DocumentIssue,
  HubKind,
  MigrationHubReading,
  ParentSlice,
  RegistryCounts,
  RegistryKind,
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
export { createListings } from "./initialization/entry-examination.js";
export type { ListingResult, Listings } from "./initialization/entry-examination.js";
export { examineProjectManifest } from "./validation/manifest.js";
export type { ManifestExamination } from "./validation/manifest.js";
export type {
  DirectoryExamination,
  DirectoryIdentity,
  EntryInfo,
  EntryType,
  ExaminedChild,
  ProjectExaminationPort,
  ProjectReadPort,
  RootIdentityResult,
} from "./initialization/project-file-system.js";
export { DEFAULT_OBSERVATION_LIMITS } from "./observation/types.js";
export type { AreaExamination, AreaPresence, ExaminationOptions, IncompleteMarker, ObservationLimits, ObservedNode, ObservedType } from "./observation/types.js";
export { examineArea, reexamineDirectory } from "./observation/walk.js";
export { areaToView, areaToWire, messageOf, toWire } from "./snapshot/message.js";
export type {
  AreaState,
  AreaView,
  AreaViewNode,
  DateFact,
  IncompleteWire,
  PartFact,
  ReasonClass,
  RecordsMessage,
  RegistryFact,
  StoryFact,
  SuperstoryFact,
  Term,
  VersionFact,
  WireArea,
  WireNode,
  WirePresence,
  WireType,
} from "./snapshot/message.js";
export { ProjectFilesError, createMemoryProjectPort } from "./snapshot/memory-port.js";
export type { ProjectFile } from "./snapshot/memory-port.js";
export { deriveSnapshot, deriveSnapshotFrom } from "./snapshot/derive.js";
export type { DeriveSnapshotOptions, Snapshot, SnapshotRecords } from "./snapshot/derive.js";
export { LANGUAGES, languageOf } from "./shared/languages.js";
export type { Language } from "./shared/languages.js";
export { ONGOING_SEGMENTS, STORIES_FOLDER, STORIES_LEVEL, STORY_FOLDER_NAME, isNestedPath, isStoryFile, targetSegments, targetWords, versionOfPath } from "./shared/targets.js";
export type { TargetKind } from "./shared/targets.js";
