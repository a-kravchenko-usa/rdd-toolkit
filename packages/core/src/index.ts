export const packageName = "@rdd-toolkit/core";

export { RddFailure, isRddFailure } from "./failure.js";
export type { FailureCategory } from "./failure.js";
export { resolveWorkingDirectory } from "./working-directory.js";
export type { ResolveWorkingDirectoryOptions } from "./working-directory.js";
export { getMethodologyVersion, listMethodologyResources, readMethodologyResource } from "./methodology.js";
export type { MethodologyResource } from "./methodology.js";
export type { MethodologyLocation } from "@rdd-toolkit/methodology";
export { initializeProject, readProjectManifest } from "./initialization/index.js";
export type {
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
} from "./initialization/index.js";
export { PROJECT_DIRECTORIES, PROJECT_MANIFEST_PATH, isIntegrationId } from "@rdd-toolkit/schemas";
export { isValidLogicalPath } from "@rdd-toolkit/methodology";
export type { ResourceKind } from "@rdd-toolkit/methodology";
