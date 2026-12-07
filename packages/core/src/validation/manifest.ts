import type { ProjectManifest } from "@rdd-toolkit/schemas";
import { examineEntry } from "../initialization/entry-examination.js";
import type { EntryExamination } from "../initialization/entry-examination.js";
import type { Listings } from "../initialization/entry-examination.js";
import { MANIFEST_DIRECTORY, readManifestFile } from "../initialization/manifest-examination.js";
import type { ProjectFileSystem } from "../initialization/project-file-system.js";
import { reasonOf } from "./reason.js";
import type { ValidationFinding, ValidationReason } from "./types.js";

export const MANIFEST_FILE = `${MANIFEST_DIRECTORY}/manifest.json`;

export type ManifestExamination =
  /** FR-003: `.rdd` is absent, or a real directory without a manifest. */
  | { kind: "not-initialized" }
  /** FR-004: something exists at `.rdd` or the manifest path, but it cannot be used. */
  | { kind: "unusable"; finding: ValidationFinding }
  | { kind: "valid"; manifest: ProjectManifest; listings: Listings };

const unusable = (finding: Omit<ValidationFinding, "severity" | "code">): ManifestExamination => ({
  kind: "unusable",
  finding: { severity: "error", code: "manifest-unusable", ...finding },
});

/**
 * The reason a problem at the manifest path itself is reported with: the text `rdd init` gives
 * (FR-004 "the same reason text"). A name differing only by letter case keeps its structured reason.
 */
function manifestReason(found: Extract<EntryExamination, { kind: "problem" }>): ValidationReason {
  const reason = reasonOf(found);
  if (reason.kind === "symbolic" || reason.kind === "wrong-type") return { kind: "manifest", text: "it is not a regular file" };
  if (reason.kind === "cannot-examine") return { kind: "manifest", text: `it cannot be examined (${reason.code})` };
  return reason;
}

/**
 * FR-003 and FR-004: examines `.rdd` and the manifest without following links, from the root
 * listing. Absence (nothing at the name and no case-only variant) is distinguished from a path
 * that exists, or cannot be shown to be absent, and cannot be used.
 */
export async function examineProjectManifest(fileSystem: ProjectFileSystem, listings: Listings, rootNames: readonly string[]): Promise<ManifestExamination> {
  const directory = await examineEntry(fileSystem, listings, MANIFEST_DIRECTORY, "directory", rootNames, true);
  if (directory.kind === "absent") return { kind: "not-initialized" };
  if (directory.kind === "problem") return unusable({ path: MANIFEST_DIRECTORY, type: "directory", reason: reasonOf(directory) });
  if (directory.kind !== "directory") return unusable({ path: MANIFEST_DIRECTORY, type: "directory", reason: { kind: "wrong-type" } });

  const inside = await listings.get(MANIFEST_DIRECTORY);
  const names = inside.ok ? inside.names : [];
  const file = await examineEntry(fileSystem, listings, MANIFEST_FILE, "file", names, false);
  if (file.kind === "absent") return { kind: "not-initialized" };
  if (file.kind === "problem") return unusable({ path: MANIFEST_FILE, type: "file", reason: manifestReason(file) });

  const read = await readManifestFile(fileSystem);
  if ("absent" in read) return { kind: "not-initialized" };
  if ("reason" in read) return unusable({ path: MANIFEST_FILE, type: "file", reason: { kind: "manifest", text: read.reason } });
  return { kind: "valid", manifest: read.manifest, listings };
}

