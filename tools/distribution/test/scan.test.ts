import { describe, expect, it } from "vitest";
import { scanArchive } from "../src/scan.js";
import type { ScanContext } from "../src/scan.js";
import type { ArchiveEntry } from "../src/tar.js";
import { archiveOf, codesOf, contract, replaceSpec, SYNTHETIC_SCAN_CONTEXT, validSpecs, verifyArchive } from "./support/fixture.js";

const context: ScanContext = SYNTHETIC_SCAN_CONTEXT;

function entry(overrides: Partial<ArchiveEntry>): ArchiveEntry {
  return { index: 0, path: "package/dist/a.js", pathIsUtf8: true, pathHasEmbeddedNul: false, type: "0", mode: 0o644, uid: 0, gid: 0, uname: "", gname: "", linkname: "", size: 0, mtime: 0, content: Buffer.from("export {};\n"), ...overrides };
}

/** Synthetic leaks, assembled from pieces so that no complete credential-shaped literal sits in this file. */
const LEAKS: readonly { id: string; leak: string }[] = [
  { id: "repository-path", leak: `see ${context.repositoryRoot}/src` },
  { id: "repository-real-path", leak: `at ${context.repositoryRealPath}/dist` },
  { id: "home-directory", leak: `cache in ${context.homeDirectory}/.cache` },
  { id: "user-name", leak: `author ${context.userName}` },
  { id: "private-key-header", leak: `-----BEGIN ${"RSA"} PRIVATE ${"KEY"}-----` },
  { id: "private-key-header", leak: `-----BEGIN ${"OPENSSH"} PRIVATE ${"KEY"}-----` },
  { id: "npm-token", leak: `token ${"npm_"}${"a1B2".repeat(9)}` },
  { id: "github-token", leak: `${"ghp_"}${"x9Y8".repeat(9)}` },
  { id: "github-fine-grained-token", leak: `${"github_pat_"}${"A1b2C3".repeat(5)}` },
  { id: "aws-access-key-id", leak: `${"AKIA"}${"B".repeat(16)}` },
  { id: "google-api-key", leak: `${"AIza"}${"c".repeat(35)}` },
  { id: "google-service-account", leak: `{ "type": "${"service_"}${"account"}" }` },
  { id: "npmrc-auth-line", leak: `${"//registry.example/:_auth"}Token=abc` },
];

describe("the bounded scan detects each listed pattern in content, name and metadata (FR-009, AC-009)", () => {
  it("lists every pattern of the contract among the synthetic leaks", () => {
    const covered = new Set(LEAKS.map((item) => item.id));
    for (const id of [...contract.scan.substitutions.map((s) => s.id), ...contract.scan.patterns.map((p) => p.id)]) expect(covered.has(id), id).toBe(true);
  });

  it.each(LEAKS.map((item, index) => [`${item.id} (#${String(index)})`, item] as const))("%s: found in the content", (_label, item) => {
    const report = scanArchive([entry({ content: Buffer.from(item.leak) })], contract.scan, context);
    expect(report.findings.map((f) => f.code)).toContain(`scan-${item.id}`);
    expect(report.findings[0]?.path).toBe("dist/a.js");
  });

  it.each(LEAKS.map((item, index) => [`${item.id} (#${String(index)})`, item] as const))("%s: found in the name", (_label, item) => {
    const report = scanArchive([entry({ path: `package/dist/${item.leak}.js` })], contract.scan, context);
    expect(report.findings.map((f) => f.code), item.leak).toContain(`scan-${item.id}`);
  });

  it.each(LEAKS.map((item, index) => [`${item.id} (#${String(index)})`, item] as const))("%s: found in the archive metadata", (_label, item) => {
    const report = scanArchive([entry({ linkname: item.leak })], contract.scan, context);
    expect(report.findings.map((f) => f.code)).toContain(`scan-${item.id}`);
  });

  it("never repeats the matched text in a finding", () => {
    for (const item of LEAKS) {
      const report = scanArchive([entry({ content: Buffer.from(item.leak) })], contract.scan, context);
      for (const finding of report.findings) expect(`${finding.code} ${finding.path ?? ""} ${finding.message}`).not.toContain(item.leak.trim());
    }
  });

  it("says in every report what it is: detection of the listed patterns only", () => {
    const report = scanArchive([entry({})], contract.scan, context);
    expect(report.findings).toEqual([]);
    expect(report.scope).toMatch(/detects only the patterns listed/);
    expect(report.scope).toMatch(/does not prove/);
  });

  it("matches a user name as a whole token, not inside a longer identifier", () => {
    const quiet = scanArchive([entry({ content: Buffer.from(`${context.userName}-extra, extra_${context.userName}, x${context.userName}y`) })], contract.scan, context);
    expect(quiet.findings).toEqual([]);
    const loud = scanArchive([entry({ content: Buffer.from(`/home/${context.userName}/project`) })], contract.scan, context);
    expect(loud.findings.map((f) => f.code)).toEqual(["scan-user-name"]);
  });

  it("reports a value that is too short to search for instead of silently skipping it", () => {
    const report = scanArchive([entry({})], contract.scan, { ...context, userName: "ab" });
    expect(report.skipped).toEqual([expect.stringMatching(/^user-name: not searched/)]);
  });

  it("is applied to a whole archive: a leak ends verification at the scan, naming the pattern", () => {
    const leaked = replaceSpec(validSpecs(), "dist/help.js", { content: `// built in ${context.repositoryRoot}\n` });
    const report = verifyArchive(archiveOf(leaked));
    expect(report.ok).toBe(false);
    expect(codesOf(report, "scan")).toEqual(["scan-repository-path"]);
    expect(report.steps.find((step) => step.id === "scan")?.notes[0]).toMatch(/detects only/);
    expect(report.notRun).toEqual(["identity", "methodology", "closure"]);
  });
});
