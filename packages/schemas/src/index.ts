export const packageName = "@rdd-toolkit/schemas";

export {
  PROJECT_DIRECTORIES,
  PROJECT_MANIFEST_FORMAT_VERSION,
  PROJECT_MANIFEST_PATH,
  ProjectManifestFormatError,
  isIntegrationId,
  isToolkitVersion,
  parseProjectManifest,
  serializeProjectManifest,
} from "./project.js";
export type { ProjectIntegration, ProjectManifest, ProjectResource } from "./project.js";
