import { lstatSync, mkdirSync, readdirSync, rmSync } from "node:fs";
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
});
