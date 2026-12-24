// A fixture repository for the release tool's integration tests (Story v3/004, plan §6.3). This helper alone runs
// `git init`, `commit` and `tag`, and only in a temporary directory under the OS temporary directory. The repository is
// laid out like this one: the real Documentation workspace, a version hub, the methodology manifest and an empty
// releases root. Its node_modules is a link to this repository's, so the fixture compiles and packs offline.
import { spawnSync } from "node:child_process";
import { appendFileSync, cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { repositoryRoot } from "../../src/root.js";

export const APPROVALS = "records/approvals.md";

/**
 * A finished changelog with a section for every version the tests release (Story v3.1/006). It does not change between releases, so an
 * archive can be carried forward.
 */
export const FIXTURE_CHANGELOG = `# Changelog\n\nThe fixture's changes.\n\n## Unreleased\n\n${["1.5.0", "1.4.0", "1.3.0", "1.2.0", "1.1.0", "1.0.9"].map((version) => `## ${version} (2026-12-16)\n\n### New\n\n- Something of ${version}.\n`).join("\n")}`;

export class FixtureRepo {
  readonly root: string;
  private approvalCount = 0;

  constructor(versionStatus: "In Development" | "Released" = "In Development") {
    this.root = mkdtempSync(path.join(os.tmpdir(), "rdd-presentation-fixture-"));
    const workspace = path.join(repositoryRoot, "public-documentation");
    for (const part of ["src", "content", "media", "documentation.json", "package.json", "tsconfig.json", "tsconfig.build.json", "LICENSE"]) {
      cpSync(path.join(workspace, part), path.join(this.root, "public-documentation", part), { recursive: true });
    }
    cpSync(path.join(repositoryRoot, "tsconfig.base.json"), path.join(this.root, "tsconfig.base.json"));
    symlinkSync(path.join(repositoryRoot, "node_modules"), path.join(this.root, "node_modules"));
    this.write(".gitignore", "node_modules\ndist/\n*.tgz\n!presentation-releases/**/*.tgz\n.presentation-release-staging/\n");
    this.write("packages/methodology/manifest.json", JSON.stringify({ methodologyVersion: "2.2.0" }));
    this.hub("v9", versionStatus);
    this.toolkitVersion("v1.1.0");
    this.write("CHANGELOG.md", FIXTURE_CHANGELOG);
    this.write("presentation-releases/ledger.jsonl", "");
    this.write("presentation-releases/MANIFEST.md", "# Manifest\n");
    this.write(APPROVALS, "# Approvals\n");
    this.git("init", "-q", "-b", "main");
    this.commit("fixture");
  }

  hub(version: string, status: "In Development" | "Released"): void {
    this.write(`knowledge/ongoing/${version}/${version}.md`, `# Version ${version}\n\n- **Status:** ${status}\n\n## Stories\n\n| Story | Status |\n|---|---|\n`);
  }

  /** Declares the Toolkit version that the release identity `release` (`v1.2.0`) names; a release is produced only under its own version. */
  toolkitVersion(release: string): void {
    this.write("apps/cli/package.json", `${JSON.stringify({ name: "rdd-toolkit", version: release.replace(/^v/, "") }, null, 2)}\n`);
  }

  // `git commit` starts a detached maintenance run. It may still be working in `.git` when the folder is removed (suspected in Issue Q-049, not reproduced), so it is switched off.
  git(...args: string[]): string {
    const result = spawnSync("git", ["-c", "maintenance.auto=false", "-c", "gc.auto=0", "-c", "user.name=fixture", "-c", "user.email=fixture@example.invalid", "-c", "commit.gpgsign=false", "-c", "tag.gpgsign=false", ...args], { cwd: this.root, encoding: "utf8" });
    if (result.status !== 0) throw new Error(`git ${args.join(" ")}: ${result.stderr}`);
    return result.stdout.trim();
  }

  write(relative: string, content: string | Buffer): void {
    const full = path.join(this.root, relative);
    mkdirSync(path.dirname(full), { recursive: true });
    writeFileSync(full, content);
  }

  read(relative: string): Buffer {
    return readFileSync(path.join(this.root, relative));
  }

  commit(message = "change"): string {
    this.git("add", "-A");
    this.git("commit", "-q", "--allow-empty", "-m", message);
    return this.git("rev-parse", "HEAD");
  }

  tag(name: string): void {
    this.git("tag", name);
  }

  /** Records a well-formed approval entry, as an agent records the Product Owner's verbatim words; returns its reference. */
  approve(release: string, type: "internal-release" | "public-presentation" = "internal-release", fields: Partial<Record<"Type" | "Release" | "Decided by" | "Date" | "Decision", string>> = {}): string {
    const id = `PA-${String(++this.approvalCount).padStart(3, "0")}`;
    const heading = `Approval ${id}: ${type} of ${release}`;
    const values = { Type: type, Release: release, "Decided by": "Toolkit Product Owner", Date: "2026-12-16", Decision: `"I approve ${type} of ${release}."`, ...fields };
    appendFileSync(path.join(this.root, APPROVALS), `\n### ${heading}\n\n${Object.entries(values).map(([key, value]) => `- **${key}:** ${value}`).join("\n")}\n- **Scope:** ${release} only.\n`);
    return `${APPROVALS}#${heading.toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, "").trim().replace(/\s/g, "-")}`;
  }

  /** Declares the version, commits, tags and returns everything `produce` needs for an internal release of `release`. */
  ready(release: string): { approval: string; commit: string } {
    this.toolkitVersion(release);
    const approval = this.approve(release);
    const commit = this.commit(`source of ${release}`);
    this.tag(release);
    return { approval, commit };
  }

  /** A fingerprint of everything Git keeps: refs, HEAD, index and configuration. */
  gitState(): string {
    return [this.git("for-each-ref"), this.git("rev-parse", "HEAD"), this.read(".git/HEAD").toString("utf8"), this.read(".git/index").toString("base64"), this.read(".git/config").toString("utf8")].join("\n");
  }

  cleanup(): void {
    rmSync(this.root, { recursive: true, force: true });
  }
}
