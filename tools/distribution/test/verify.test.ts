import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, describe, expect, it, vi } from "vitest";
import { sha256OfBytes } from "../src/inventory.js";
import { archiveOf, replaceSpec, validPackageJson, validSpecs } from "./support/fixture.js";
import { checkoutDir } from "./support/checkout.js";
import { buildArchive } from "./support/archive-writer.js";

vi.setConfig({ testTimeout: 60_000 });

const cli = path.resolve(import.meta.dirname, "..", "dist", "cli.js");
const work = mkdtempSync(path.join(os.tmpdir(), "dist-verify-"));
afterAll(() => rmSync(work, { recursive: true, force: true }));

function run(args: string[]) {
  const result = spawnSync(process.execPath, [cli, ...args], { encoding: "utf8", cwd: work });
  return { code: result.status, stdout: result.stdout, stderr: result.stderr };
}

function write(name: string, bytes: Buffer): string {
  const file = path.join(work, name);
  writeFileSync(file, bytes);
  return file;
}

const valid = archiveOf(validSpecs());

describe("cli.js verify (the demo of slice 1)", () => {
  it("verifies a correct archive: exit 0, every step passed, and says what the scan is", () => {
    const file = write("valid.tgz", valid.bytes);
    const before = readdirSync(work).sort();
    const result = run(["verify", file, "--sha256", valid.sha256]);
    expect(result.stderr).toBe("");
    expect(result.code, result.stdout).toBe(0);
    expect(result.stdout).toContain(`sha256 ${valid.sha256}`);
    expect(result.stdout).toContain("verified: every check passed");
    for (const title of ["digest equals the expected SHA-256", "strict archive reader", "archive safety", "inventory contract", "exclusions and policies", "bounded pattern scan", "package identity and metadata", "bundled methodology", "module-graph closure"]) {
      expect(result.stdout).toContain(`passed  ${title}`);
    }
    expect(result.stdout).toMatch(/note: The scan detects only the patterns listed/);
    expect(result.stdout).not.toContain(work);
    expect(readdirSync(work).sort()).toEqual(before);
  });

  it("gives the same result with the repository named explicitly", () => {
    const file = write("valid2.tgz", valid.bytes);
    const result = run(["verify", file, "--sha256", valid.sha256, "--repository", checkoutDir]);
    expect(result.code).toBe(0);
  });

  it("fails first on a digest that differs, naming expected and actual, and runs nothing else", () => {
    const file = write("digest.tgz", valid.bytes);
    const result = run(["verify", file, "--sha256", "a".repeat(64)]);
    expect(result.code).toBe(1);
    expect(result.stdout).toContain("digest-mismatch");
    expect(result.stdout).toContain(`expected ${"a".repeat(64)}, actual ${valid.sha256}`);
    expect(result.stdout).toContain("not run  archive-reader");
    expect(result.stdout).toContain("REJECTED");
    expect(result.stdout).not.toContain("passed  strict archive reader");
  });

  it("rejects a hostile archive, naming the entry and reason, and reports the later steps as not run", () => {
    const hostile = buildArchive([...validSpecs(), { path: "package/../escape.js", content: "x" }, { path: "package/dist/link.js", type: "2", linkname: "../x" }]);
    const file = write("hostile.tgz", hostile);
    const result = run(["verify", file, "--sha256", sha256OfBytes(hostile)]);
    expect(result.code).toBe(1);
    expect(result.stdout).toContain('path-traversal "package/../escape.js"');
    expect(result.stdout).toContain('symbolic-link "package/dist/link.js"');
    expect(result.stdout).toContain("not run  inventory");
    expect(result.stdout).not.toContain("passed  inventory contract");
    expect(result.stdout).toContain("REJECTED");
  });

  it("rejects an archive with an extra file, naming it", () => {
    const extra = archiveOf([...validSpecs(), { path: "package/dist/stale-canary.js", content: "x" }]);
    const result = run(["verify", write("extra.tgz", extra.bytes), "--sha256", extra.sha256]);
    expect(result.code).toBe(1);
    expect(result.stdout).toContain("unexpected dist/stale-canary.js");
    expect(result.stdout).toContain("not run  exclusions-and-policy");
  });

  it("checks the statement fingerprint when given", () => {
    const file = write("fp.tgz", valid.bytes);
    const statement = validSpecs().find((spec) => spec.path === "package/PLATFORMS.md")?.content as Buffer;
    const good = run(["verify", file, "--sha256", valid.sha256, "--statement-fingerprint", sha256OfBytes(statement)]);
    expect(good.code).toBe(0);
    expect(good.stdout).toContain("passed  statement fingerprint");
    const bad = run(["verify", file, "--sha256", valid.sha256, "--statement-fingerprint", "b".repeat(64)]);
    expect(bad.code).toBe(1);
    expect(bad.stdout).toContain("statement-fingerprint-mismatch");
  });

  it("treats usage and operational problems as exit 2 with the problem on stderr", () => {
    const file = write("usage.tgz", valid.bytes);
    const cases: string[][] = [
      ["unknown"],
      ["verify"],
      ["verify", file],
      ["verify", file, "--sha256", "XYZ"],
      ["verify", file, "--sha256", valid.sha256, "--bogus"],
      ["verify", file, "extra", "--sha256", valid.sha256],
      ["verify", file, "--sha256", valid.sha256, "--statement-fingerprint", "zz"],
      ["verify", path.join(work, "missing.tgz"), "--sha256", valid.sha256],
    ];
    for (const args of cases) {
      const result = run(args);
      expect(result.code, args.join(" ")).toBe(2);
      expect(result.stderr, args.join(" ")).toMatch(/^distribution-tools: error: /);
      expect(result.stdout, args.join(" ")).toBe("");
    }
    expect(run(["verify", path.join(work, "missing.tgz"), "--sha256", valid.sha256]).stderr).toContain("missing.tgz");
    expect(run(["verify", path.join(work, "missing.tgz"), "--sha256", valid.sha256]).stderr).not.toContain(work);
  });

  it("prints its usage for --help (exit 0) and for no command (exit 2)", () => {
    expect(run(["--help"]).code).toBe(0);
    expect(run(["verify", "--help"]).stdout).toContain("Usage:");
    const none = run([]);
    expect(none.code).toBe(2);
    expect(none.stdout).toContain("Commands:");
  });
});

describe("the kind of a file (Story v3.1/006, FR-009, AC-008)", () => {
  const marked = `${JSON.stringify({ ...validPackageJson(), private: true }, null, 2)}\n`;
  const testBuild = archiveOf(replaceSpec(validSpecs(), "package.json", { content: marked }));
  const consistency = (name: string, built: { bytes: Buffer; sha256: string }) => {
    const evidence = path.join(work, "empty-evidence");
    mkdirSync(evidence, { recursive: true });
    // The command reads which artifact the evidence belongs to; with no record beside it, the statement cannot be supported.
    writeFileSync(path.join(evidence, "artifact.json"), JSON.stringify({ sha256: built.sha256 }));
    return run(["consistency", "--tarball", write(name, built.bytes), "--sha256", built.sha256, "--evidence", evidence]);
  };

  it("verify names it", () => {
    const test = run(["verify", write("test-build.tgz", testBuild.bytes), "--sha256", testBuild.sha256]);
    expect(test.code, test.stdout).toBe(0);
    expect(test.stdout).toContain("  kind test build (npm refuses to publish it)\n");
    const publication = run(["verify", write("publication-build.tgz", valid.bytes), "--sha256", valid.sha256]);
    expect(publication.stdout).toContain("  kind publication build\n");
  });

  it("consistency refuses a test build before it looks at any evidence, and goes on with a publication build", () => {
    const refused = consistency("consistency-test.tgz", testBuild);
    expect(refused.code).toBe(1);
    expect(refused.stdout).toMatch(/^consistency: test-build: .*pack --publication.*\n$/);
    const examined = consistency("consistency-publication.tgz", valid);
    expect(examined.stdout).not.toContain("test-build");
    expect(examined.stdout).toContain("consistency: ");
  });
});
