// Package safety (FR-019, FR-020) and privacy (NFR-04) of a produced tarball (Story v3/004, GT-R1).
import os from "node:os";
import { PRESENTATION_PACKAGE } from "./paths.js";
import type { TarEntry } from "./tar.js";

const ALLOWED = [/^package\/package\.json$/, /^package\/rdd-artifact\.json$/, /^package\/documentation\.json$/, /^package\/LICENSE$/, /^package\/CHANGELOG\.md$/, /^package\/dist\/[A-Za-z0-9._/-]+\.(js|d\.ts)$/, /^package\/content\/[a-z0-9/_.-]+\.md$/, /^package\/media\/[A-Za-z0-9/_.-]+$/];
/** The files of the presentation package (Story v3/005, FR-049, plan §3.2). */
const PRESENTATION_ALLOWED = [/^package\/package\.json$/, /^package\/rdd-artifact\.json$/, /^package\/CONTRACTS\.md$/, /^package\/LICENSE$/, /^package\/THIRD-PARTY-NOTICES\.md$/, /^package\/dist\/[A-Za-z0-9._/-]+\.(js|d\.ts|css)$/];
const PRESENTATION_REQUIRED = ["CONTRACTS.md", "LICENSE", "THIRD-PARTY-NOTICES.md"];
const PRESENTATION_PEERS = new Set(["react", "react-dom"]);
/** The only runtime dependencies the presentation package may declare (decision PD-1): the Markdown, CodeMirror and Lezer packages Studio pins. */
const PRESENTATION_DEPENDENCIES = new Set([
  "micromark",
  "mdast-util-from-markdown",
  ...["autolink-literal", "strikethrough", "table", "task-list-item"].flatMap((name) => [`mdast-util-gfm-${name}`, `micromark-extension-gfm-${name}`]),
  ...["commands", "lang-css", "lang-html", "lang-javascript", "lang-json", "lang-markdown", "lang-yaml", "language", "legacy-modes", "search", "state", "view"].map((name) => `@codemirror/${name}`),
  "@lezer/highlight",
]);
const LIFECYCLE = ["preinstall", "install", "postinstall", "prepare", "prepack", "postpack", "prepublish", "prepublishOnly", "publish", "postpublish"];
const EXACT = /^\d+\.\d+\.\d+$/;

const escape = (text: string): string => text.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");

/**
 * Text that must not appear in a release: local paths, user names, e-mail addresses, credentials, Landing records.
 * `/Users/you/` is the Documentation's illustrative home directory, which its pages call illustrative; it is the one
 * home directory allowed. The producing machine's own home directory and user name are refused by name.
 */
export const PRIVACY: readonly { name: string; pattern: RegExp }[] = [
  { name: "an absolute local path", pattern: /(?:^|[\s"'`(=])(?:\/Users\/(?!you\/)[^/\s]+\/|\/home\/(?!you\/)[a-z][^/\s]*\/|\/private\/(?:tmp|var)\/|\/var\/folders\/|[A-Za-z]:\\\\Users\\\\|file:\/\/\/)/m },
  { name: "the producing machine's home directory", pattern: new RegExp(escape(os.homedir())) },
  { name: "the producing user's name", pattern: new RegExp(`(?<![A-Za-z0-9_-])${escape(os.userInfo().username)}(?![A-Za-z0-9_-])`) },
  { name: "an e-mail address", pattern: /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/ },
  { name: "a credential", pattern: /-----BEGIN [A-Z ]*PRIVATE KEY-----|\bgh[pousr]_[A-Za-z0-9]{20,}|\bnpm_[A-Za-z0-9]{30,}|\bsk-[A-Za-z0-9_-]{20,}|\bAKIA[0-9A-Z]{16}\b|_authToken\s*=/ },
  { name: "a Landing-internal record", pattern: /landing-evidence|rdd_toolkit_landing|toolkit-integration-and-single-source-of-truth|complete-documentation-content/ },
];

/** Why an artifact's kind and package name do not belong together: the presentation kind is `@rdd-toolkit/presentation`, and that package is of no other kind. */
export function kindProblems(file: string, kind: string, name: string): string[] {
  if (kind === "presentation" && name !== PRESENTATION_PACKAGE) return [`${file}: an artifact of the presentation kind is ${PRESENTATION_PACKAGE}, not ${name} (FR-049)`];
  if (kind !== "presentation" && name === PRESENTATION_PACKAGE) return [`${file}: ${PRESENTATION_PACKAGE} is an artifact of the presentation kind, not of the ${kind} kind (FR-049)`];
  return [];
}

/** Every safety and privacy problem of a package's tarball entries. */
export function packageProblems(file: string, entries: readonly TarEntry[], expected: { name: string; version: string; kind: "documentation" | "presentation" }): string[] {
  const problems: string[] = [];
  // The presentation kind has rules of its own, and its package is `@rdd-toolkit/presentation` and no other (Story v3/005, Slice 9: D8-1 as the
  // Product Owner accepted it). The rules go by the kind, so that no other package name escapes them, and the kind and the name go together.
  const presentation = expected.kind === "presentation";
  problems.push(...kindProblems(file, expected.kind, expected.name));
  for (const entry of entries) {
    const where = `${file} ${entry.path}`;
    if (!entry.path.startsWith("package/") || entry.path.split("/").includes("..") || entry.path.includes("\\")) problems.push(`${where}: an entry outside package/`);
    if (entry.type !== "file" && entry.type !== "directory") problems.push(`${where}: a ${entry.type}, not a regular file or directory`);
    if (entry.type === "file" && expected.kind === "documentation" && !ALLOWED.some((pattern) => pattern.test(entry.path))) problems.push(`${where}: not part of the Documentation package (FR-019)`);
    if (entry.type === "file" && presentation && !PRESENTATION_ALLOWED.some((pattern) => pattern.test(entry.path))) problems.push(`${where}: not part of the presentation package (FR-049)`);
    if (entry.type === "file") {
      const text = entry.data.toString("utf8");
      for (const rule of PRIVACY) if (rule.pattern.test(text)) problems.push(`${where}: contains ${rule.name} (NFR-04)`);
    }
  }
  const manifest = entries.find((entry) => entry.path === "package/package.json");
  if (!manifest) return [...problems, `${file}: no package/package.json`];
  let pkg: Record<string, unknown>;
  try {
    pkg = JSON.parse(manifest.data.toString("utf8")) as Record<string, unknown>;
  } catch {
    return [...problems, `${file} package/package.json: not JSON`];
  }
  if (pkg["name"] !== expected.name || pkg["version"] !== expected.version) problems.push(`${file} package/package.json: names ${String(pkg["name"])}@${String(pkg["version"])}, not ${expected.name}@${expected.version}`);
  if (pkg["private"] !== true) problems.push(`${file} package/package.json: not private`);
  const scripts = (pkg["scripts"] ?? {}) as Record<string, unknown>;
  if (pkg["scripts"] !== undefined) problems.push(`${file} package/package.json: has scripts${LIFECYCLE.some((name) => name in scripts) ? " (including lifecycle scripts)" : ""}`);
  if (pkg["bin"] !== undefined) problems.push(`${file} package/package.json: has bin`);
  if (pkg["bundleDependencies"] !== undefined || pkg["bundledDependencies"] !== undefined) problems.push(`${file} package/package.json: has bundleDependencies`);
  for (const [name, range] of Object.entries((pkg["dependencies"] ?? {}) as Record<string, unknown>)) {
    if (typeof range !== "string" || !EXACT.test(range)) problems.push(`${file} package/package.json: dependency ${name} is not an exact version (${String(range)})`);
  }
  for (const field of presentation ? ["optionalDependencies"] : ["optionalDependencies", "peerDependencies"]) if (pkg[field] !== undefined) problems.push(`${file} package/package.json: has ${field}`);
  if (presentation) problems.push(...presentationProblems(file, entries, pkg));
  if (!entries.some((entry) => entry.path === "package/rdd-artifact.json")) problems.push(`${file}: no package/rdd-artifact.json`);
  return problems;
}

/** What is required of the presentation package beyond the rules of every kind: its files, its peers, its dependencies and its notices. */
function presentationProblems(file: string, entries: readonly TarEntry[], pkg: Record<string, unknown>): string[] {
  const problems: string[] = [];
  const contentOf = (name: string): string | undefined => entries.find((entry) => entry.type === "file" && entry.path === `package/${name}`)?.data.toString("utf8");
  for (const name of PRESENTATION_REQUIRED) if (contentOf(name) === undefined) problems.push(`${file}: no package/${name}`);
  for (const name of Object.keys((pkg["peerDependencies"] ?? {}) as Record<string, unknown>)) if (!PRESENTATION_PEERS.has(name)) problems.push(`${file} package/package.json: peer dependency ${name}; only react and react-dom may be peers`);
  const notices = contentOf("THIRD-PARTY-NOTICES.md");
  for (const name of Object.keys((pkg["dependencies"] ?? {}) as Record<string, unknown>)) {
    if (!PRESENTATION_DEPENDENCIES.has(name)) problems.push(`${file} package/package.json: dependency ${name} is not one the presentation package may declare (PD-1)`);
    if (notices !== undefined && !notices.includes(`\`${name}\``)) problems.push(`${file} package/THIRD-PARTY-NOTICES.md: does not list the dependency ${name}`);
  }
  return problems;
}
