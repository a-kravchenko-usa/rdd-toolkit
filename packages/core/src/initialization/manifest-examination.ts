import { RddFailure } from "../failure.js";
import { PROJECT_MANIFEST_PATH, ProjectManifestFormatError, parseProjectManifest } from "@rdd-toolkit/schemas";
import type { ProjectManifest } from "@rdd-toolkit/schemas";
import { codeOf } from "./plan.js";
import type { Listings } from "./plan.js";
import type { ProjectFileSystem } from "./project-file-system.js";

const MAX_MANIFEST_BYTES = 1024 * 1024;
export const MANIFEST_DIRECTORY = ".rdd";
const MANIFEST_NAME = "manifest.json";

function invalidManifest(reason: string): RddFailure {
  return new RddFailure(
    "operational",
    `existing project manifest ${JSON.stringify(PROJECT_MANIFEST_PATH)} is invalid: ${reason}; nothing was changed`,
  );
}

/**
 * FR-012: examines an existing manifest without following links. Returns a valid manifest, `undefined` when there is no manifest to examine
 * (planning then classifies the paths), and throws an operational failure for an invalid one.
 */
export async function examineManifest(fileSystem: ProjectFileSystem, listings: Listings): Promise<ProjectManifest | undefined> {
  const root = await listings.get("");
  if (!root.ok) throw new RddFailure("operational", `the project root cannot be examined (${root.code})`);
  if (!root.names.includes(MANIFEST_DIRECTORY)) return undefined;

  try {
    if ((await fileSystem.inspect(MANIFEST_DIRECTORY))?.type !== "directory") return undefined;
  } catch {
    return undefined;
  }
  const inside = await listings.get(MANIFEST_DIRECTORY);
  if (!inside.ok || !inside.names.includes(MANIFEST_NAME)) return undefined;

  let info;
  try {
    info = await fileSystem.inspect(PROJECT_MANIFEST_PATH);
  } catch (error) {
    throw invalidManifest(`it cannot be examined (${codeOf(error)})`);
  }
  if (info === undefined) return undefined;
  // A symbolic link is not a regular file either: it is refused, never followed.
  if (info.type !== "file") throw invalidManifest("it is not a regular file");

  let bytes: Uint8Array;
  try {
    bytes = await fileSystem.readPrefix(PROJECT_MANIFEST_PATH, MAX_MANIFEST_BYTES + 1);
  } catch (error) {
    throw invalidManifest(`it cannot be read (${codeOf(error)})`);
  }
  if (bytes.length > MAX_MANIFEST_BYTES) throw invalidManifest("it is larger than 1 MiB");

  let text: string;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    throw invalidManifest("it is not valid UTF-8 text");
  }
  try {
    return parseProjectManifest(text);
  } catch (error) {
    if (error instanceof ProjectManifestFormatError) throw invalidManifest(error.message);
    throw error;
  }
}

