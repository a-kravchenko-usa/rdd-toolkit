import { serializeProjectManifest } from "@rdd-toolkit/schemas";
import type { ProjectManifest } from "@rdd-toolkit/schemas";
import { PROJECT_DIRECTORIES, PROJECT_MANIFEST_PATH } from "../src/index.js";

export { PROJECT_DIRECTORIES, PROJECT_MANIFEST_PATH };

/** Manifest text for tests: valid by default, with optional overrides applied after serialization (so they may be invalid). */
export function serializeProjectManifestForTest(methodologyVersion = "1.0.0", overrides: Record<string, unknown> = {}): string {
  const manifest: ProjectManifest = {
    formatVersion: 1,
    methodologyVersion,
    toolkitVersion: "0.0.0",
    integrations: [],
    resources: [],
  };
  const parsed = JSON.parse(serializeProjectManifest(manifest)) as Record<string, unknown>;
  return `${JSON.stringify({ ...parsed, ...overrides }, null, 2)}\n`;
}
