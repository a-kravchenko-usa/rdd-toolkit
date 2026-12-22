import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";

/** A throwaway git repository with workspaces, used to exercise the reporter in isolation. */
export class Fixture {
  readonly root: string;

  constructor() {
    this.root = mkdtempSync(path.join(os.tmpdir(), "rdd-reporter-fixture-"));
    this.git("init", "-q");
    this.write("package.json", JSON.stringify({ name: "fixture", private: true, workspaces: ["packages/*"] }));
    this.write(".gitignore", "node_modules/\n");
  }

  // `git commit` starts a detached maintenance run. It may still be working in `.git` when the folder is removed (suspected in Issue Q-049, not reproduced), so it is switched off.
  git(...args: string[]): string {
    const result = spawnSync(
      "git",
      ["-c", "maintenance.auto=false", "-c", "gc.auto=0", "-c", "user.name=fixture", "-c", "user.email=fixture@example.invalid", "-c", "commit.gpgsign=false", ...args],
      { cwd: this.root, encoding: "utf8" },
    );
    if (result.status !== 0) throw new Error(`git ${args.join(" ")}: ${result.stderr}`);
    return result.stdout.trim();
  }

  write(relative: string, content: string): void {
    const full = path.join(this.root, relative);
    mkdirSync(path.dirname(full), { recursive: true });
    writeFileSync(full, content);
  }

  /** Adds a workspace with the given test files (path relative to the workspace -> source). */
  workspace(dir: string, tests: Record<string, string>): void {
    this.write(`${dir}/package.json`, JSON.stringify({ name: `@fixture/${path.basename(dir)}`, scripts: { test: "vitest run" } }));
    for (const [file, source] of Object.entries(tests)) this.write(`${dir}/${file}`, source);
  }

  commit(message = "fixture"): string {
    this.git("add", "-A");
    this.git("commit", "-q", "-m", message);
    return this.git("rev-parse", "HEAD");
  }

  cleanup(): void {
    rmSync(this.root, { recursive: true, force: true });
  }
}

/** Test sources use vitest globals, so fixtures need no module resolution. */
export const passing = (name: string): string => `test(${JSON.stringify(name)}, () => { expect(1).toBe(1); });\n`;
export const failing = (name: string, message = "boom"): string =>
  `test(${JSON.stringify(name)}, () => { throw new Error(${JSON.stringify(message)}); });\n`;
