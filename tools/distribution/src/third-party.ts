import type { Contract } from "./contract.js";
import { sortFindings } from "./finding.js";
import type { Finding, SourceReader } from "./finding.js";
import { packageRelative } from "./inventory.js";
import type { ArchiveEntry } from "./tar.js";

// Third-party code in the package (Story v2/002, PD-3; policy `vendored-third-party-code`): which components
// ship, that each is the locked version, that the notices carry each one's copyright and license text, and
// that the built page contacts no origin.

const CODE = "policy-vendored-third-party-code";

/** URL-shaped strings in the page bundle that are not addresses the page contacts: XML namespace identifiers, and the text React builds for an error message. */
export const PAGE_URL_IDENTIFIERS: readonly RegExp[] = [/^http:\/\/www\.w3\.org\//, /^https:\/\/react\.dev\/errors\//];

/** A scheme prefix with no host: `http://` or `https://` and nothing after it (the autolink extension prepends one to a `www.` address; it names no origin). */
const SCHEME_PREFIX = /^https?:\/\/$/;

/**
 * An import STATEMENT: `@import` followed by `url(`, by whitespace and a quote, or directly by a quote that opens a string. The bare word as a token
 * name is not one: a quote that CLOSES it is followed by the punctuation of a list or an object (`"@import":204`, `["@import","@media"]`, `` `@import`] ``).
 * No address can begin with that punctuation, and every absolute address is still refused by the URL rules.
 */
const IMPORT_STATEMENT = /@import(?:\s*url\s*\(|\s+\\?["'`]|\\?["'`](?![:,\])}]|$))/;

const PAGE_PREFIX = /^lib\/[^/]+\/dist\/page\//;

const squeeze = (text: string): string => text.replace(/\s+/g, " ").trim();

function parseJson(bytes: Buffer | undefined): Record<string, unknown> | undefined {
  if (bytes === undefined) return undefined;
  try {
    const value: unknown = JSON.parse(bytes.toString("utf8"));
    return typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : undefined;
  } catch {
    return undefined;
  }
}

/** The `name@version` tokens the descriptor says ship (vendored and bundled). */
export function declaredTokens(contract: Contract): string[] {
  return [...contract.descriptor.vendored, ...contract.descriptor.bundled].map((component) => `${component.name}@${component.version}`).sort();
}

/** Findings for a page file that names an origin: any absolute URL other than the two identifier patterns and a bare scheme prefix (`http://` or `https://` with no host), a protocol-relative URL, an `@import` statement, `url(http…)` or a call of `importScripts`. */
export function checkPageOrigins(relative: string, text: string): Finding[] {
  const findings: Finding[] = [];
  for (const match of text.matchAll(/https?:\/\/[^\s"'`)<>\\]*/g)) {
    if (SCHEME_PREFIX.test(match[0])) continue;
    if (!PAGE_URL_IDENTIFIERS.some((pattern) => pattern.test(match[0]))) findings.push({ code: "page-origin", path: relative, message: `the page names an origin: ${match[0].slice(0, 80)}` });
  }
  if (/["'`(]\/\/[a-z0-9.-]+\.[a-z]/i.test(text)) findings.push({ code: "page-origin", path: relative, message: "the page contains a protocol-relative URL" });
  // A CALL of importScripts loads a script by address; xterm.js only reads `importScripts` to detect a worker, which names no origin (Story v2/004, F-2).
  if (IMPORT_STATEMENT.test(text) || /url\(\s*["']?https?:|\bimportScripts\s*\(/.test(text)) findings.push({ code: "page-origin", path: relative, message: "the page imports a resource by URL" });
  return findings;
}

/**
 * The checks of policy `vendored-third-party-code` that need the archive: the declared components are exactly the allowed
 * tokens and the locked versions; the vendored package inside the archive is the declared one; the notices name every
 * component and contain its license text; and no page file names an origin. Vendored bytes themselves are compared with the
 * locked installation by the inventory (`governedBy`).
 */
export function checkThirdParty(entries: readonly ArchiveEntry[], contract: Contract, source: SourceReader): Finding[] {
  const findings: Finding[] = [];
  const add = (message: string, path?: string): void => void findings.push({ code: CODE, ...(path === undefined ? {} : { path }), message });
  const allowed = contract.policy.find((policy) => policy.id === "vendored-third-party-code")?.allow ?? [];
  const declared = declaredTokens(contract);
  for (const token of declared) if (!allowed.includes(token)) add(`${token} ships but the policy does not allow it`);
  for (const token of allowed) if (!declared.includes(token)) add(`${token} is allowed by the policy but the descriptor does not declare it`);

  const byPath = new Map(entries.map((entry) => [packageRelative(entry.path), entry]));
  const lock = parseJson(source("package-lock.json"))?.["packages"] as Record<string, { version?: unknown }> | undefined;
  for (const component of [...contract.descriptor.vendored, ...contract.descriptor.bundled]) {
    const token = `${component.name}@${component.version}`;
    const installedAt = "installedAt" in component && component.installedAt !== undefined ? component.installedAt : `node_modules/${component.name}`;
    const locked = lock?.[installedAt]?.version;
    if (locked !== component.version) add(`${token} is not the locked version (the lockfile has ${typeof locked === "string" ? locked : "none"})`);
    if (component.license !== "MIT") add(`${token} is not MIT-licensed`);
    const installed = parseJson(source(`${installedAt}/package.json`));
    if (installed?.["version"] !== component.version) add(`${token} is not the installed version`);
  }
  for (const vendored of contract.descriptor.vendored) {
    const packed = parseJson(byPath.get(`${vendored.packedAt}/package.json`)?.content);
    if (packed?.["name"] !== vendored.name || packed["version"] !== vendored.version) add(`the vendored package at ${vendored.packedAt} is not ${vendored.name}@${vendored.version}`, `${vendored.packedAt}/package.json`);
    if (!byPath.has(vendored.entry)) add(`the vendored entry ${vendored.entry} is not in the archive`, vendored.entry);
  }

  const notices = byPath.get("THIRD-PARTY-NOTICES.md")?.content.toString("utf8");
  if (notices === undefined) add("THIRD-PARTY-NOTICES.md is not in the archive", "THIRD-PARTY-NOTICES.md");
  else {
    const flat = squeeze(notices);
    for (const component of [...contract.descriptor.vendored, ...contract.descriptor.bundled]) {
      const named = notices.split("\n").some((line) => line.includes(component.name) && line.includes(component.version));
      if (!named) add(`the notices do not name ${component.name} ${component.version}`, "THIRD-PARTY-NOTICES.md");
      const base = "installedAt" in component && component.installedAt !== undefined ? component.installedAt : `node_modules/${component.name}`;
      const license = source("licenseSource" in component && component.licenseSource !== undefined ? component.licenseSource : `${base}/LICENSE`);
      if (license === undefined) add(`the license of ${component.name} cannot be read`, "THIRD-PARTY-NOTICES.md");
      else if (!flat.includes(squeeze(license.toString("utf8")))) add(`the notices do not contain the license text of ${component.name}`, "THIRD-PARTY-NOTICES.md");
    }
  }

  for (const [relative, entry] of byPath) {
    if (PAGE_PREFIX.test(relative)) findings.push(...checkPageOrigins(relative, entry.content.toString("utf8")));
  }
  return sortFindings(findings);
}
