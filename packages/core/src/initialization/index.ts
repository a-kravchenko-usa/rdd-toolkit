import { createProjectFileSystem } from "./project-file-system.js";
import { runInitialization } from "./engine.js";
import type { InitializationRequest, InitializationResult } from "./types.js";

export type {
  ConflictReason,
  InitializationConflict,
  InitializationIntegration,
  InitializationLeftover,
  InitializationPlanEntry,
  InitializationRequest,
  InitializationResult,
} from "./types.js";

/**
 * Initializes (or previews the initialization of) the project at `request.root`. It binds the
 * Node file system port to that root and runs the procedure; Core never prints or exits.
 */
export function initializeProject(request: InitializationRequest): Promise<InitializationResult> {
  return runInitialization(request, createProjectFileSystem(request.root));
}
