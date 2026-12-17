// The artifact version rule (Story v3/004, FR-022, plan §1.5).
import { createHash } from "node:crypto";

export interface ArtifactDigests {
  /** Over `documentation.json`, `content/**` and `media/**`. */
  content: string;
  /** Over everything else except `rdd-artifact.json`, with `package.json`'s version removed. */
  code: string;
}

/** Digests of a package's files, keyed by their path inside the package (`documentation.json`, `dist/index.js`, ...). */
export function digestsOf(files: ReadonlyMap<string, Buffer>): ArtifactDigests {
  const content = createHash("sha256");
  const code = createHash("sha256");
  for (const path of [...files.keys()].sort()) {
    if (path === "rdd-artifact.json") continue;
    let bytes = files.get(path)!;
    if (path === "package.json") {
      const pkg = JSON.parse(bytes.toString("utf8")) as Record<string, unknown>;
      delete pkg["version"];
      bytes = Buffer.from(JSON.stringify(pkg));
    }
    const target = path === "documentation.json" || path.startsWith("content/") || path.startsWith("media/") ? content : code;
    target.update(`${path}\0${createHash("sha256").update(bytes).digest("hex")}\0`);
  }
  return { content: content.digest("hex"), code: code.digest("hex") };
}

export type VersionDecision = { ok: true } | { ok: false; problem: string; carryForward?: boolean };

/**
 * Checks a requested new version against the latest produced Documentation artifact: major is the format version;
 * minor follows a change to the content or navigation; patch follows a packaging-only change; nothing changed means
 * the artifact must be carried forward instead.
 */
export function checkVersion(requested: string, formatMajor: number, previous: { version: string; digests: ArtifactDigests } | null, current: ArtifactDigests): VersionDecision {
  const match = /^(\d+)\.(\d+)\.(\d+)$/.exec(requested);
  if (!match) return { ok: false, problem: `the version ${requested} is not MAJOR.MINOR.PATCH` };
  const [major, minor, patch] = match.slice(1).map(Number) as [number, number, number];
  if (major !== formatMajor) return { ok: false, problem: `the major version ${major} is not the format version ${formatMajor}` };
  if (previous === null) {
    return requested === `${formatMajor}.0.0` ? { ok: true } : { ok: false, problem: `the first artifact of format version ${formatMajor} is ${formatMajor}.0.0, not ${requested}` };
  }
  const [pMajor, pMinor, pPatch] = previous.version.split(".").map(Number) as [number, number, number];
  let expected: string;
  if (pMajor !== formatMajor) expected = `${formatMajor}.0.0`;
  else if (previous.digests.content !== current.content) expected = `${pMajor}.${pMinor + 1}.0`;
  else if (previous.digests.code !== current.code) expected = `${pMajor}.${pMinor}.${pPatch + 1}`;
  else return { ok: false, problem: `nothing differs from ${previous.version}: carry that artifact forward instead of producing a new one`, carryForward: true };
  return `${major}.${minor}.${patch}` === expected ? { ok: true } : { ok: false, problem: `the version after ${previous.version} for this change is ${expected}, not ${requested}` };
}
