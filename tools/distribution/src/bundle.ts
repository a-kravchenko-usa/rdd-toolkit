import { mkdirSync, readFileSync, readdirSync, writeFileSync, existsSync } from "node:fs";
import path from "node:path";
import type { ScanPatterns } from "./contract.js";
import { ToolFailure } from "./errors.js";
import { sha256OfBytes } from "./inventory.js";

/** The most the tracked evidence bundle may hold (S-2). */
export const MAX_BUNDLE_BYTES = 5 * 1024 * 1024;

export interface BundleFile {
  /** Relative path inside the bundle, with `/`. */
  readonly path: string;
  readonly content: Buffer;
  /** True only when the substitution step ran on this content. */
  readonly sanitized: boolean;
}

export class BundleRefusal extends ToolFailure {
  constructor(
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "BundleRefusal";
  }
}

export interface Substitutions {
  readonly repositoryRoot: string;
  readonly repositoryRealPath: string;
  readonly homeDirectory: string;
  readonly userName: string;
}

const ARCHIVE_SUFFIXES = [".tgz", ".tar", ".gz", ".zip", ".7z", ".bz2", ".xz"];
const TEXT_SUFFIXES = [".json", ".txt"];

/** Applies the three declared substitutions, longest value first, and counts them (plan §4.10). */
export function sanitize(text: string, substitutions: Substitutions): { text: string; counts: Record<string, number> } {
  const pairs: [string, string, string][] = [
    [substitutions.repositoryRealPath, "<REPOSITORY>", "repository"],
    [substitutions.repositoryRoot, "<REPOSITORY>", "repository"],
    [substitutions.homeDirectory, "<HOME>", "home"],
    [substitutions.userName, "<USER>", "user"],
  ];
  pairs.sort((a, b) => b[0].length - a[0].length);
  const counts: Record<string, number> = { repository: 0, home: 0, user: 0 };
  let result = text;
  for (const [value, token, name] of pairs) {
    if (value.length < 3) continue;
    const parts = result.split(value);
    counts[name] = (counts[name] ?? 0) + parts.length - 1;
    result = parts.join(token);
  }
  return { text: result, counts };
}

/** What the tracked bundle accepts: sanitized UTF-8 text (`.json`, `.txt`) with no archive, binary, credential shape or remaining machine value. */
export function checkBundleFile(file: BundleFile, patterns: ScanPatterns, substitutions: Substitutions): void {
  const lower = file.path.toLowerCase();
  if (ARCHIVE_SUFFIXES.some((suffix) => lower.endsWith(suffix))) throw new BundleRefusal("archive-refused", `the bundle never holds an archive or a tarball: ${file.path}`);
  if (!TEXT_SUFFIXES.some((suffix) => lower.endsWith(suffix))) throw new BundleRefusal("binary-refused", `the bundle holds only .json and .txt files: ${file.path}`);
  if (file.content.includes(0)) throw new BundleRefusal("binary-refused", `a file with a NUL byte is a binary, not text: ${file.path}`);
  let text: string;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(file.content);
  } catch {
    throw new BundleRefusal("binary-refused", `a file that is not valid UTF-8 text: ${file.path}`);
  }
  if (!file.sanitized) throw new BundleRefusal("unsanitized-refused", `the substitution step did not run on ${file.path}`);
  for (const pattern of patterns.patterns) {
    if (new RegExp(pattern.regex).test(text)) throw new BundleRefusal("credential-refused", `${file.path} matches the credential pattern "${pattern.id}"`);
  }
  for (const value of [substitutions.repositoryRoot, substitutions.repositoryRealPath, substitutions.homeDirectory]) {
    if (value.length >= 4 && text.includes(value)) throw new BundleRefusal("unsanitized-refused", `${file.path} still holds a machine path after substitution`);
  }
}

/** Reads the raw evidence directory into sanitized bundle files, with the substitution counts. */
export function sanitizeRawDirectory(raw: string, substitutions: Substitutions): { files: BundleFile[]; counts: Record<string, number>; rawDigests: Record<string, string> } {
  const files: BundleFile[] = [];
  const rawDigests: Record<string, string> = {};
  const counts: Record<string, number> = { repository: 0, home: 0, user: 0 };
  for (const entry of readdirSync(raw, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile()) continue;
    const full = path.join(entry.parentPath, entry.name);
    const relative = path.relative(raw, full).split(path.sep).join("/");
    const bytes = readFileSync(full);
    rawDigests[relative] = sha256OfBytes(bytes);
    if (bytes.includes(0) || ARCHIVE_SUFFIXES.some((suffix) => relative.toLowerCase().endsWith(suffix)) || !TEXT_SUFFIXES.some((suffix) => relative.toLowerCase().endsWith(suffix))) {
      files.push({ path: relative, content: bytes, sanitized: false });
      continue;
    }
    const result = sanitize(bytes.toString("utf8"), substitutions);
    for (const key of Object.keys(counts)) counts[key] = (counts[key] ?? 0) + (result.counts[key] ?? 0);
    files.push({ path: relative, content: Buffer.from(result.text), sanitized: true });
  }
  return { files: files.sort((a, b) => (a.path < b.path ? -1 : 1)), counts, rawDigests };
}

/**
 * Writes the tracked bundle (S-2): `…/evidence/<artifact sha256>/`. It accepts only sanitized
 * UTF-8 text, refuses an archive, a binary, an unsanitized file or a credential-shaped one, stops at
 * 5 MiB, and writes `bundle.json` with the SHA-256 of every file and of every raw file. Nothing is
 * written when any file is refused.
 */
export function writeBundle(options: {
  destination: string;
  artifact: { sha256: string; name: string; size: number };
  files: readonly BundleFile[];
  counts: Record<string, number>;
  rawDigests: Record<string, string>;
  patterns: ScanPatterns;
  substitutions: Substitutions;
}): void {
  if (path.basename(options.destination) !== options.artifact.sha256 || path.basename(path.dirname(options.destination)) !== "evidence") {
    throw new BundleRefusal("destination-refused", "the bundle goes only to a folder named evidence/<artifact SHA-256>");
  }
  for (const file of options.files) checkBundleFile(file, options.patterns, options.substitutions);
  const total = options.files.reduce((sum, file) => sum + file.content.length, 0);
  if (total > MAX_BUNDLE_BYTES) throw new BundleRefusal("size-refused", `the bundle would hold ${String(total)} bytes, more than ${String(MAX_BUNDLE_BYTES)}`);
  if (existsSync(options.destination)) throw new BundleRefusal("destination-refused", "the bundle folder already exists; it is never overwritten");
  const index = {
    artifact: options.artifact,
    substitutions: { tokens: ["<REPOSITORY>", "<HOME>", "<USER>"], counts: options.counts },
    files: options.files.map((file) => ({ path: file.path, sha256: sha256OfBytes(file.content), bytes: file.content.length })),
    raw: Object.entries(options.rawDigests).map(([file, sha256]) => ({ path: file, sha256 })),
    totalBytes: total,
  };
  mkdirSync(options.destination, { recursive: true });
  for (const file of options.files) {
    const target = path.join(options.destination, ...file.path.split("/"));
    mkdirSync(path.dirname(target), { recursive: true });
    writeFileSync(target, file.content);
  }
  writeFileSync(path.join(options.destination, "bundle.json"), `${JSON.stringify(index, null, 2)}\n`);
}
