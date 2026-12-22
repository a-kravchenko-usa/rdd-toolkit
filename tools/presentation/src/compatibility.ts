// The compatibility gate of the first ordered release that introduces the presentation artifact (Story v3/005, Slice 9; FR-052, D-3, plan §6.4).
// Backward compatibility is demonstrated against the consumer's actual parser and gates by a recorded run outside this repository; this module
// only checks that the release cites such a record. The record is a Markdown section at the source revision, holding two fields the tool reads:
//
//   - **Result:** compatible
//   - **Tool sources:** <SHA-256 of tools/presentation/src, as `toolSourcesDigest` computes it>
//
// The second field binds the record to the release tool that produced its fixture releases: it must equal the digest of the tool's sources at the
// release's source revision, so that a run made with another version of the tool does not stand for this one.
import { createHash } from "node:crypto";
import { anchorOf } from "./approval.js";
import { revisionFiles, workingFiles } from "./builders/presentation.js";
import { showFile } from "./git.js";

export const TOOL_SOURCES = "tools/presentation/src/";

/** SHA-256 over the release tool's sources, each as `<path>\0<SHA-256 of its bytes>\n` in path order, at `revision` or in the working tree. */
export function toolSourcesDigest(root: string, revision: string | null): string {
  const files = revision === null ? workingFiles(root, [TOOL_SOURCES]) : revisionFiles(root, revision, [TOOL_SOURCES]);
  const lines = [...files]
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([file, bytes]) => `${file}\0${createHash("sha256").update(bytes).digest("hex")}\n`);
  return createHash("sha256").update(lines.join("")).digest("hex");
}

/** Why `reference` (`path#anchor`) is not a passing compatibility record for the tool at `revision`; empty when it is one. */
export function compatibilityProblems(root: string, revision: string, reference: string | undefined): string[] {
  if (!reference) return ["--compatibility is required: this release is the first to hold the presentation artifact (D-3)"];
  const hash = reference.indexOf("#");
  if (hash <= 0) return [`--compatibility ${reference} is not <path>#<anchor>`];
  const file = reference.slice(0, hash);
  const anchor = reference.slice(hash + 1);
  const text = showFile(root, revision, file);
  if (!text) return [`--compatibility ${reference}: ${file} does not exist at ${revision}; a record only in the working tree is not evidence`];
  const lines = text.toString("utf8").split("\n");
  const start = lines.findIndex((line) => /^#{1,6} /.test(line) && anchorOf(line.replace(/^#+ /, "")) === anchor);
  if (start < 0) return [`--compatibility ${reference}: no heading with that anchor at ${revision}`];
  const level = /^#+/.exec(lines[start]!)![0].length;
  const end = lines.findIndex((line, index) => index > start && /^#{1,6} /.test(line) && /^#+/.exec(line)![0].length <= level);
  const fields = new Map<string, string>();
  for (const line of lines.slice(start + 1, end < 0 ? undefined : end)) {
    const field = /^- \*\*([A-Za-z ]+):\*\* (.*)$/.exec(line);
    if (field && !fields.has(field[1]!)) fields.set(field[1]!, field[2]!.trim());
  }
  const problems: string[] = [];
  if (fields.get("Result") !== "compatible") problems.push(`--compatibility ${reference}: Result is ${JSON.stringify(fields.get("Result") ?? null)}, not compatible`);
  const digest = toolSourcesDigest(root, revision);
  if (fields.get("Tool sources") !== digest) problems.push(`--compatibility ${reference}: Tool sources is ${JSON.stringify(fields.get("Tool sources") ?? null)}; the release tool at ${revision} is ${digest}, so the record was made with another tool`);
  return problems;
}
