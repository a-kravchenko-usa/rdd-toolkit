import path from "node:path";
import type { ProjectManifest } from "@rdd-toolkit/schemas";
import { examineManifest } from "./manifest-examination.js";
import { createListings } from "./plan.js";
import { createProjectFileSystem } from "./project-file-system.js";

export type ProjectManifestReading = { status: "absent" } | { status: "valid"; manifest: ProjectManifest };

/**
 * Reads the project manifest at `root` and nothing else: no link is followed, nothing is
 * written. `absent` means there is no manifest to examine; a manifest that exists but is not
 * valid throws the operational failure that `initializeProject` also uses. `root` must be the
 * canonical absolute project root (see `resolveWorkingDirectory`).
 */
export async function readProjectManifest(root: string): Promise<ProjectManifestReading> {
  if (typeof root !== "string" || !path.isAbsolute(root)) throw new Error("the project root must be an absolute path");
  const fileSystem = createProjectFileSystem(root);
  const manifest = await examineManifest(fileSystem, createListings(fileSystem));
  return manifest === undefined ? { status: "absent" } : { status: "valid", manifest };
}
