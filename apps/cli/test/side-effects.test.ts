import { lstatSync, mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { binPath, cleanEnv, exec, fixturePath, tempDir } from "./process-helpers.js";

vi.setConfig({ testTimeout: 60_000 });

function snapshot(root: string): string[] {
  const out: string[] = [];
  const walk = (dir: string): void => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      const stat = lstatSync(full);
      out.push(`${path.relative(root, full)}|${stat.size}|${stat.mtimeMs}|${stat.mode}`);
      if (entry.isDirectory()) walk(full);
    }
  };
  walk(root);
  return out.sort();
}

let work: string;
let home: string;
beforeEach(() => {
  work = tempDir("rdd-cli-fx-work-");
  home = tempDir("rdd-cli-fx-home-");
});
afterEach(() => {
  rmSync(work, { recursive: true, force: true });
  rmSync(home, { recursive: true, force: true });
});

const BUILT_IN: string[][] = [[], ["--help"], ["-h"], ["--version"], ["nope"], [""], ["--bogus"], ["--cwd"], ["--cwd", "missing", "--version"]];
const WITH_COMMANDS: string[][] = [
  ["ok"],
  ["--cwd", ".", "ok"],
  ["--cwd", "missing", "ok"],
  ["--cwd=", "ok"],
  ["fail-usage"],
  ["fail-operational"],
  ["fail-internal"],
  ["ok", "--bogus"],
  ["ok", "extra"],
  ["ok", "--help"],
];

describe("side-effect freedom", () => {
  it("leaves the working directory and the home directory unchanged and creates no .rdd", async () => {
    mkdirSync(path.join(work, "existing"));
    const env = cleanEnv({ HOME: home, USERPROFILE: home, XDG_CONFIG_HOME: path.join(home, ".config") });
    const beforeWork = snapshot(work);
    const beforeHome = snapshot(home);

    for (const args of BUILT_IN) await exec(binPath, args, { cwd: work, env });
    for (const args of WITH_COMMANDS) await exec(fixturePath, args, { cwd: work, env });

    expect(snapshot(work)).toEqual(beforeWork);
    expect(snapshot(home)).toEqual(beforeHome);
    expect(snapshot(work).join("\n")).not.toContain(".rdd");
    expect(snapshot(home).join("\n")).not.toContain(".rdd");
  });

  it("init invocations that must not write leave the project and the home directory unchanged, creating no .rdd", async () => {
    const env = cleanEnv({ HOME: home, USERPROFILE: home, XDG_CONFIG_HOME: path.join(home, ".config") });
    const clean = path.join(work, "clean");
    const conflicting = path.join(work, "conflicting");
    const invalid = path.join(work, "invalid");
    for (const dir of [clean, conflicting, invalid]) mkdirSync(dir);
    writeFileSync(path.join(conflicting, "AGENTS.md"), "user content");
    mkdirSync(path.join(invalid, ".rdd"));
    writeFileSync(path.join(invalid, ".rdd", "manifest.json"), "{ nope");

    const initialized = path.join(work, "initialized");
    const userClaude = path.join(work, "user-claude");
    mkdirSync(initialized);
    mkdirSync(userClaude);
    writeFileSync(path.join(userClaude, "CLAUDE.md"), "the user's own instructions\n");
    await exec(binPath, ["init"], { cwd: initialized, env });
    const before = [snapshot(clean), snapshot(conflicting), snapshot(invalid), snapshot(home), snapshot(initialized), snapshot(userClaude)];
    const runs: Array<[string, string[]]> = [
      [clean, ["init", "--help"]],
      [clean, ["init", "--dry-run"]],
      [clean, ["init", "extra"]],
      [clean, ["init", "--unknown"]],
      [clean, ["init", "--agent", "x"]],
      [clean, ["agent"]],
      [clean, ["agent", "claude-code", "extra"]],
      [clean, ["agent", "claude-code", "--prompt"]],
      [clean, ["agent", "nope"]],
      [clean, ["agent", "claude-code", "--prompt", "update"]],
      [clean, ["agent", "claude-code"]],
      [invalid, ["agent", "claude-code"]],
      [initialized, ["agent", "claude-code", "--prompt", "update"]],
      [clean, ["agent", "--help"]],
      [clean, ["agents", "--help"]],
      [clean, ["agents", "extra"]],
      [clean, ["agents", "--all"]],
      [clean, ["init", "--agent"]],
      [clean, ["init", "--agent", ""]],
      [clean, ["init", "--agent", "claude-code,claude-code"]],
      [clean, ["init", "--agent", "claude-code", "--dry-run"]],
      [clean, ["init", "--agent", "claude-code", "--agent", "claude-code"]],
      [userClaude, ["init", "--agent", "claude-code", "--dry-run"]],
      [userClaude, ["init", "--agent", "claude-code"]],
      // Adding an integration to an initialized project writes (Story v3/002); its preview does not.
      [initialized, ["init", "--agent", "claude-code", "--dry-run"]],
      [clean, ["init", "--dry-run", "--dry-run"]],
      [conflicting, ["init", "--dry-run"]],
      [conflicting, ["init"]],
      [invalid, ["init", "--dry-run"]],
      [invalid, ["init"]],
    ];
    for (const [cwd, args] of runs) await exec(binPath, args, { cwd, env });

    expect([snapshot(clean), snapshot(conflicting), snapshot(invalid), snapshot(home), snapshot(initialized), snapshot(userClaude)]).toEqual(before);
    expect(snapshot(clean).join("\n")).not.toContain(".rdd");
    expect(snapshot(conflicting).join("\n")).not.toContain(".rdd");
    expect(snapshot(home)).toEqual([]);
  });
});

