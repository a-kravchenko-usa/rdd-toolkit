import { createProjectFileSystem } from "../initialization/project-file-system.js";
import { runUpdate } from "./engine.js";
import type { UpdateRequest, UpdateResult } from "./types.js";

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
} from "./types.js";

/**
 * Updates (or, without a confirmation, previews the update of) the methodology of the project at
 * `request.root`. It binds the Node file system port to that root and runs the procedure; Core
 * never prints or exits.
 */
export async function updateProject(request: UpdateRequest): Promise<UpdateResult> {
  return runUpdate(request, createProjectFileSystem(request.root));
}
