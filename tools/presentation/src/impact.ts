// Impact detection (Story v3/004, FR-015 to FR-018, plan §1.4). `impact` is read-only: it compares every declared
// source in the working tree with the digest recorded when its page was last verified. `verify-page` refreshes one
// page's digests, and only with a cited record of the check (PM-1's explicit verification).
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { commitOf, dirtyPaths } from "./git.js";
import { WORKSPACE } from "./paths.js";
import type { SourceDeclarations } from "./sources.js";

export const DECLARATIONS = `${WORKSPACE}/sources.json`;
const sha256 = (bytes: Buffer): string => createHash("sha256").update(bytes).digest("hex");
const HEX = /^[0-9a-f]{64}$/;

export class DeclarationError extends Error {
  constructor(readonly problems: string[]) {
    super(`invalid source declarations:\n  ${problems.join("\n  ")}`);
  }
}

/** The pages of the navigation data, by the key `files` uses. */
function pagesOf(root: string): string[] {
  const documentation = JSON.parse(readFileSync(path.join(root, WORKSPACE, "documentation.json"), "utf8")) as { files: { page: string }[] };
  return documentation.files.map((file) => file.page);
}

/** Reads and checks `sources.json`; throws a `DeclarationError` listing every problem. */
export function readDeclarations(root: string): SourceDeclarations {
  const file = path.join(root, DECLARATIONS);
  if (!existsSync(file)) throw new DeclarationError([`${DECLARATIONS} does not exist`]);
  let data: SourceDeclarations;
  try {
    data = JSON.parse(readFileSync(file, "utf8")) as SourceDeclarations;
  } catch {
    throw new DeclarationError([`${DECLARATIONS} is not JSON`]);
  }
  const problems: string[] = [];
  if (typeof data.basis !== "string" || !/^[0-9a-f]{40}$/.test(data.basis)) problems.push("basis: not a 40-hex revision");
  if (typeof data.pages !== "object" || data.pages === null) throw new DeclarationError([...problems, "pages: not an object"]);
  const known = pagesOf(root);
  for (const page of known) if (!(page in data.pages)) problems.push(`${page}: no declaration (declare its sources, or none with a reason)`);
  for (const [page, entry] of Object.entries(data.pages)) {
    if (!known.includes(page)) problems.push(`${page}: not a page of documentation.json`);
    if (!Array.isArray(entry.sources)) {
      problems.push(`${page}: sources is not a list`);
      continue;
    }
    if (entry.sources.length === 0 && !(typeof entry.reason === "string" && entry.reason.trim())) problems.push(`${page}: no sources and no reason`);
    for (const source of entry.sources) {
      if (typeof source.path !== "string" || source.path.startsWith("/") || source.path.split("/").includes("..")) problems.push(`${page}: ${JSON.stringify(source.path)} is not a repository-relative path`);
      if (typeof source.sha256 !== "string" || !HEX.test(source.sha256)) problems.push(`${page}: ${source.path}: the digest is not 64 hexadecimal characters`);
    }
    if (entry.sources.length > 0 && (typeof entry.verified?.record !== "string" || !entry.verified.record || typeof entry.verified.revision !== "string")) problems.push(`${page}: no verification record`);
  }
  if (problems.length > 0) throw new DeclarationError(problems);
  return data;
}

export interface PageImpact {
  page: string;
  changed: string[];
  missing: string[];
}

/** Every page with a declared source that differs from its recorded digest, or is missing. Writes nothing. */
export function impact(root: string): PageImpact[] {
  const declarations = readDeclarations(root);
  const affected: PageImpact[] = [];
  for (const [page, entry] of Object.entries(declarations.pages)) {
    const changed: string[] = [];
    const missing: string[] = [];
    for (const source of entry.sources) {
      const file = path.join(root, source.path);
      if (!existsSync(file)) missing.push(source.path);
      else if (sha256(readFileSync(file)) !== source.sha256) changed.push(source.path);
    }
    if (changed.length > 0 || missing.length > 0) affected.push({ page, changed, missing });
  }
  return affected;
}

export class VerifyRefusal extends Error {}

/** The anchors of a Markdown file's headings, as a renderer derives them. */
function anchorsOf(markdown: string): string[] {
  return markdown
    .split("\n")
    .filter((line) => /^#{1,6} /.test(line))
    .map((line) => line.replace(/^#+ /, "").toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, "").trim().replace(/\s/g, "-"));
}

/**
 * Refreshes one page's recorded digests after its statements were checked against the current sources, citing the
 * record of that check (`path#anchor`). Refuses without a record, for an unknown page, for anything that would select
 * several pages, and while a declared source of the page has uncommitted changes (uncommitted work is not evidence).
 */
export function verifyPage(root: string, page: string, record: string | undefined): { page: string; refreshed: string[]; revision: string } {
  if (!record) throw new VerifyRefusal("verify-page requires --record <path#anchor>: the record of the check that the page's statements are accurate");
  if (/[*?,\s]/.test(page) || page === "" || page === "all" || page === ".") throw new VerifyRefusal(`"${page}" would select several pages: verify-page refreshes exactly one page`);
  const declarations = readDeclarations(root);
  const entry = declarations.pages[page];
  if (!entry) throw new VerifyRefusal(`${page} is not a declared page`);
  const hash = record.indexOf("#");
  const recordFile = hash > 0 ? record.slice(0, hash) : "";
  const anchor = record.slice(hash + 1);
  if (!recordFile || !existsSync(path.join(root, recordFile)) || !anchorsOf(readFileSync(path.join(root, recordFile), "utf8")).includes(anchor)) {
    throw new VerifyRefusal(`the record ${record} does not resolve to a heading in an existing file`);
  }
  const dirty = new Set(dirtyPaths(root));
  const uncommitted = entry.sources.map((source) => source.path).filter((source) => dirty.has(source));
  if (uncommitted.length > 0) throw new VerifyRefusal(`declared sources of ${page} have uncommitted changes, which are not evidence: ${uncommitted.join(", ")}`);
  const refreshed: string[] = [];
  for (const source of entry.sources) {
    const file = path.join(root, source.path);
    if (!existsSync(file)) throw new VerifyRefusal(`${source.path} is missing: remove or replace the declaration before verifying ${page}`);
    const digest = sha256(readFileSync(file));
    if (digest !== source.sha256) refreshed.push(source.path);
    source.sha256 = digest;
  }
  const revision = commitOf(root, "HEAD")!;
  entry.verified = { record, revision };
  writeFileSync(path.join(root, DECLARATIONS), `${JSON.stringify(declarations, null, 2)}\n`);
  return { page, refreshed, revision };
}
