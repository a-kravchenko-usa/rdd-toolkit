import { createProjectFileSystem } from "./project-file-system.js";
import { runAdoption } from "./adoption.js";
import type { AdoptionRequest, AdoptionResult } from "./adoption-types.js";
import { runInitialization } from "./engine.js";
import type { InitializationRequest, InitializationResult } from "./types.js";

export type {
  CompletionAction,
  CompletionEntry,
  CompletionRefusal,
  NotRepairedFile,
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
} from "./types.js";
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
  UnverifiableReason,
} from "./adoption-types.js";
export { readProjectManifest } from "./project-manifest.js";
export type { ProjectManifestReading } from "./project-manifest.js";

/**
 * Initializes (or previews the initialization of) the project at `request.root`. It binds the
 * Node file system port to that root and runs the procedure; Core never prints or exits.
 */
export function initializeProject(request: InitializationRequest): Promise<InitializationResult> {
  return runInitialization(request, createProjectFileSystem(request.root));
}

/**
 * Inspects (or, with `confirm`, adopts) the existing project at `request.root`: establishes the
 * project manifest from what is verified byte for byte, and writes nothing else. It binds the
 * Node file system port to that root and runs the procedure; Core never prints or exits.
 */
export function adoptProject(request: AdoptionRequest): Promise<AdoptionResult> {
  return runAdoption(request, createProjectFileSystem(request.root));
}
