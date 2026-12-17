/**
 * The file-level record reader bound to the project's filesystem (plan §1.4, FR-018 to FR-020). The reading itself is
 * `read.ts`, over any read port (v3/005, plan-contracts §7.2); this module adds only the filesystem binding, and
 * re-exports the reading so that its importers are unchanged.
 */

import { createProjectFileSystem } from "../initialization/project-file-system.js";
import { readProjectRecordsWith } from "./read.js";
import type { ProjectRecords } from "./read.js";

export { RECORD_READ_BOUND, readProjectRecordsWith, readRecords } from "./read.js";
export type { ProjectRecords, RecordIssue, RecordsRead, StoryRecords, VersionRecords } from "./read.js";

export interface ProjectRecordsRequest {
  readonly root: string;
}

/** Reads the contracted records of the project at `request.root`. Read-only; never throws for a document. */
export function readProjectRecords(request: ProjectRecordsRequest): Promise<ProjectRecords> {
  return readProjectRecordsWith(createProjectFileSystem(request.root));
}
