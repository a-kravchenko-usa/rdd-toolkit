import { createProjectFileSystem } from "../initialization/project-file-system.js";
import { runValidation } from "./engine.js";
import type { ValidationRequest, ValidationResult } from "./types.js";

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
} from "./types.js";

/**
 * Validates the structure of the project at `request.root`: read-only, it binds the Node file
 * system port to that root and runs the procedure. Core never prints or exits.
 */
export function validateProject(request: ValidationRequest): Promise<ValidationResult> {
  return runValidation(request, createProjectFileSystem(request.root));
}
