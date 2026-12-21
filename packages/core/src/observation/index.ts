import { createProjectFileSystem, isObservationSupported } from "../initialization/project-file-system.js";
import type { ProjectFileSystem } from "../initialization/project-file-system.js";
import type { ProjectObservation } from "./types.js";
import { DEFAULT_OBSERVATION_LIMITS } from "./types.js";
import { examineArea, reexamineDirectory } from "./walk.js";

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
} from "./types.js";
export { DEFAULT_OBSERVATION_LIMITS } from "./types.js";

/**
 * Opens the read-only observation of one project (Story v2/003). It is bound to the canonical project root, examines
 * directories under the containment guarantee of the filesystem port and never opens a file. `options.fileSystem` is
 * the test seam (any port); the shipped command never sets it.
 */
export function openProjectObservation(root: string, options?: { readonly fileSystem?: ProjectFileSystem }): ProjectObservation {
  const port = options?.fileSystem ?? createProjectFileSystem(root);
  return {
    supported: options?.fileSystem !== undefined || isObservationSupported(),
    rootIdentity: () => port.rootIdentity(),
    examineArea: (area, examination) => examineArea(port, area, examination),
    reexamineDirectory: (directory, examination) => reexamineDirectory(port, directory, examination),
    watch: (handlers, areas) => port.watchRoot(handlers, { areas: areas ?? [], limits: { maxEntries: DEFAULT_OBSERVATION_LIMITS.maxEntries, maxDepth: DEFAULT_OBSERVATION_LIMITS.maxDepth } }),
  };
}
