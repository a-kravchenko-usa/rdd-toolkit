import { spawn } from "node:child_process";
import { constants, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import { tempDir, write } from "./init-helpers.js";
import { binPath, cleanEnv, exec, finish, fsTracePath, mockExecutable, startPausedUpdate } from "./process-helpers.js";
import type { Finished } from "./process-helpers.js";
import { earlierClaudeProject, managedState, rddEntries, readText, referenceState, stableSnapshot, temporaryNames, writeEarlierProject } from "./update-helpers.js";
import type { ManagedState } from "./update-helpers.js";

// Story 007, slice 7: process-level evidence for `rdd update` (AC-002, AC-007, AC-009, AC-021, NFR-4, NFR-8).
// Evidence kinds are kept distinct and each states only what it shows: a runtime trace of the Node `fs`
// API (not of the operating system), the behavior of a tripwire executable, an unread standard-input pipe,
// and equality of results across environments. There is no runtime trace of network use or of environment reads.

vi.setConfig({ testTimeout: 120_000 });

const at = (root: string, relative: string): string => path.join(root, ...relative.split("/"));
const home = (): string => tempDir("rdd-cli-up-home-");
const env = (h: string, extra: Record<string, string> = {}): NodeJS.ProcessEnv => cleanEnv({ HOME: h, USERPROFILE: h, PATH: "/nonexistent-directory", ...extra });
const rdd = (args: string[], h: string, extra: Record<string, string> = {}): Promise<Finished> => exec(binPath, args, { env: env(h, extra) });
const identifierIn = (text: string): string => /^Plan identifier: ([0-9a-f]{64})$/m.exec(text)?.[1] ?? "";

interface Access {
  operation: string;
  path: string;
  flags?: number | string | null;
}

async function traced(args: string[], h: string): Promise<{ result: Finished; accesses: Access[] }> {
  const file = path.join(tempDir("rdd-cli-up-trace-"), "trace.jsonl");
  const result = await exec(process.execPath, ["--import", fsTracePath, binPath, ...args], { env: env(h, { RDD_FS_TRACE: file }), viaNode: false });
  const accesses = existsSync(file) ? readFileSync(file, "utf8").trim().split("\n").filter((l) => l !== "").map((l) => JSON.parse(l) as Access) : [];
  return { result, accesses };
}

const MUTATING = new Set([
  "appendFile", "appendFileSync", "chmod", "chmodSync", "copyFile", "copyFileSync", "link", "linkSync", "mkdir", "mkdirSync", "rename", "renameSync",
  "rm", "rmSync", "rmdir", "rmdirSync", "symlink", "symlinkSync", "truncate", "truncateSync", "unlink", "unlinkSync", "utimes", "utimesSync",
  "writeFile", "writeFileSync", "createWriteStream",
]);

function opensForWriting(access: Access): boolean {
  if (access.operation !== "open" && access.operation !== "openSync") return false;
  const flags = access.flags;
  if (typeof flags === "number") return (flags & (constants.O_WRONLY | constants.O_RDWR | constants.O_CREAT | constants.O_TRUNC | constants.O_APPEND)) !== 0;
  if (typeof flags === "string") return /[wa+]/.test(flags);
  return false;
}
const writes = (accesses: readonly Access[]): Access[] => accesses.filter((a) => MUTATING.has(a.operation) || opensForWriting(a));

/** An earlier project with Knowledge, user files and a repository directory around it. */
async function project(): Promise<string> {
  const root = tempDir("rdd-cli-up-");
  await writeEarlierProject(root, { integrations: ["claude-code"] });
  write(root, "knowledge/fundamental/sentinel.md", "sentinel\n");
  write(root, "knowledge/ongoing/v1/v1.md", "sentinel\n");
  write(root, ".claude/commands/x.md", "my command\n");
  write(root, ".git/sentinel", "sentinel\n");
  write(root, ".gitignore", "ignored\n");
  return root;
}

describe("a preview is strictly read-only and touches only what the plan names (AC-007, AC-009)", () => {
  it("opens nothing for writing, mutates nothing, runs no process, and never names Knowledge or a version-control path", async () => {
    const root = await project();
    const before = stableSnapshot(root);
    const { result, accesses } = await traced(["update", "--cwd", root], home());
    expect(result.code).toBe(0);
    expect(accesses.length).toBeGreaterThan(0);
    expect(writes(accesses)).toEqual([]);
    expect(stableSnapshot(root)).toEqual(before);
    for (const access of accesses) {
      expect(access.path, `${access.operation} ${access.path}`).not.toMatch(/(^|\/)\.git(ignore)?(\/|$)/);
      expect(access.path.startsWith(at(root, "knowledge")), `${access.operation} ${access.path}`).toBe(false);
      expect(access.path.startsWith(at(root, ".claude/commands")), `${access.operation} ${access.path}`).toBe(false);
    }
  });

  it("while coordination state exists, a preview changes neither it nor anything else", async () => {
    const root = await project();
    write(root, ".rdd/update.lock", "held by someone\n");
    const before = stableSnapshot(root);
    const outcome = await rdd(["update", "--cwd", root], home());
    expect(outcome.code).toBe(0);
    expect(outcome.stdout).toContain('Note: ".rdd/update.lock" exists.');
    expect(stableSnapshot(root)).toEqual(before);
  });
});

describe("a confirmed run writes only the planned paths, the manifest and its own run state (AC-009)", () => {
  it("every mutation is inside the project at a planned path, the manifest or `.rdd`, and Knowledge and `.git` are never named", async () => {
    const root = await project();
    const preview = await rdd(["update", "--cwd", root], home());
    const identifier = identifierIn(preview.stdout);
    const planned = new Set(
      preview.stdout
        .split("\n")
        .filter((line) => /^ {2}\S/.test(line))
        .map((line) => /^ {2}(\S+)/.exec(line)?.[1]?.replace(/\/$/, ""))
        .filter((value): value is string => value !== undefined),
    );
    const { result, accesses } = await traced(["update", "--cwd", root, "--confirm", identifier], home());
    expect(result.code, result.stderr).toBe(0);
    const permitted = (target: string): boolean => {
      const relative = path.relative(root, target).split(path.sep).join("/");
      if (relative.startsWith("..")) return false;
      return relative === ".rdd" || relative.startsWith(".rdd/") || planned.has(relative) || [...planned].some((p) => relative === p);
    };
    for (const access of writes(accesses)) expect(permitted(access.path), `${access.operation} ${access.path}`).toBe(true);
    for (const access of accesses) {
      expect(access.path, `${access.operation} ${access.path}`).not.toMatch(/(^|\/)\.git(ignore)?(\/|$)/);
      expect(access.path.startsWith(at(root, "knowledge")), `${access.operation} ${access.path}`).toBe(false);
    }
    expect(readText(root, ".git/sentinel")).toBe("sentinel\n");
  });
});

describe("no form of `rdd update` depends on anything outside the project (AC-021, FR-020)", () => {
  /** The result with the project root made comparable, since two projects have two roots. */
  const normalized = (outcome: Finished, root: string): Finished => ({ ...outcome, stdout: outcome.stdout.split(root).join("<root>"), stderr: outcome.stderr.split(root).join("<root>") });

  it("gives identical results with and without `.git`, with an empty PATH, canary environment values, no HOME and a tripwire executable on PATH", async () => {
    const withGit = await project();
    const withoutGit = await project();
    rmSync(at(withoutGit, ".git"), { recursive: true });
    rmSync(at(withoutGit, ".gitignore"));
    const record = path.join(tempDir("rdd-cli-up-trip-"), "ran");
    const tripwire = mockExecutable("git", record);
    mockExecutable("claude", record);
    const plain = normalized(await rdd(["update", "--cwd", withGit], home()), withGit);
    const noGit = normalized(await rdd(["update", "--cwd", withoutGit], home()), withoutGit);
    expect(noGit).toEqual(plain);
    const canary = normalized(
      await exec(binPath, ["update", "--cwd", withGit], { env: { ...cleanEnv({ PATH: tripwire, RDD_CANARY: "canary-value", NODE_OPTIONS: "", XDG_CONFIG_HOME: "/nonexistent", GIT_DIR: "/nonexistent" }), HOME: undefined } as NodeJS.ProcessEnv }),
      withGit,
    );
    expect(canary).toEqual(plain);
    expect(existsSync(record)).toBe(false);
  });

  it("never reads standard input: an open pipe that is never written to does not hold it up", async () => {
    const root = await project();
    const child = spawn(process.execPath, [binPath, "update", "--cwd", root], { env: env(home()), stdio: ["pipe", "pipe", "pipe"] });
    const outcome = await finish(child);
    expect(outcome.code).toBe(0);
    expect(outcome.stdout).toContain("Plan identifier: ");
  });
});

describe("a Toolkit upgrade alone changes nothing (AC-002, FR-002)", () => {
  it("a project recorded by another Toolkit version at the equal methodology version is up to date and not written", async () => {
    const root = tempDir("rdd-cli-up-equal-");
    await writeEarlierProject(root, { version: "2.3.0" });
    const manifestFile = at(root, ".rdd/manifest.json");
    writeFileSync(manifestFile, readFileSync(manifestFile, "utf8").replace('"toolkitVersion": "0.0.0"', '"toolkitVersion": "9.9.9"'));
    const before = stableSnapshot(root);
    for (const args of [["update"], ["update", "--confirm", "b".repeat(64)]]) {
      const outcome = await rdd(["--cwd", root, ...args], home());
      expect(outcome).toEqual({ code: 0, signal: null, stdout: `Project root: ${root}\nAlready up to date with methodology 2.3.0. Nothing was changed.\n`, stderr: "" });
    }
    expect(stableSnapshot(root)).toEqual(before);
    expect(readText(root, ".rdd/manifest.json")).toContain('"toolkitVersion": "9.9.9"');
  });
});

describe("`rdd update --help` and an empty directory", () => {
  it("leave a directory, a sentinel beside it and the home directory unchanged, and run no process", async () => {
    const parent = tempDir("rdd-cli-up-parent-");
    const target = path.join(parent, "empty");
    mkdirSync(target);
    write(parent, "sentinel.txt", "sentinel\n");
    const h = home();
    const homeBefore = stableSnapshot(h);
    const before = stableSnapshot(parent);
    expect((await exec(binPath, ["update", "--help"], { cwd: target, env: env(h) })).code).toBe(0);
    expect((await exec(binPath, ["update"], { cwd: target, env: env(h) })).code).toBe(1);
    expect(stableSnapshot(parent)).toEqual(before);
    expect(stableSnapshot(h)).toEqual(homeBefore);
  });
});

// ---- Interruption, termination and kill (slice 8; FR-013, FR-014, FR-015; AC-012, AC-013, AC-028) ----

const CLOSING = 'The project\'s methodology files may be a mix of versions until the update is completed. This run wrote no manifest.\nRun "rdd update" again to review what remains.\n';
const reached = async (paused: ReturnType<typeof startPausedUpdate>): Promise<void> => paused.reached;

/** How many files each state has at its updated bytes. */
const updatedCount = (state: ManagedState, reference: ManagedState): number => Object.entries(state.files).filter(([file, digest]) => digest === reference.files[file]).length;

describe("SIGINT and SIGTERM during the application (FR-014)", () => {
  for (const signal of ["SIGINT", "SIGTERM"] as const) {
    for (const point of ["file:2", "before-manifest"]) {
      it(`${signal} at ${point}: the interruption outcome, what this run changed, the old manifest, nothing left, and a rerun converges to the uninterrupted state`, async () => {
        const reference = await referenceState();
        const project = await earlierClaudeProject();
        const scratch = tempDir("rdd-cli-up-hs-");
        const paused = startPausedUpdate(project.root, point, path.join(scratch, "reached"), project.home, ["--confirm", project.identifier]);
        await reached(paused);
        paused.child.kill(signal);
        const result = await finish(paused.child);
        if (signal === "SIGINT") expect(result).toMatchObject({ code: 130, signal: null });
        else expect(result).toMatchObject({ code: null, signal: "SIGTERM" });
        expect(result.stdout).toBe("");
        expect(result.stderr.startsWith("rdd: error: update was interrupted\nChanged before the interruption:\n")).toBe(true);
        expect(result.stderr.endsWith(CLOSING)).toBe(true);
        expect(result.stderr).not.toContain("Left in place:");
        const state = managedState(project.root, project.files);
        expect(state.manifest).toBe(project.before.manifest);
        const changed = updatedCount(state, reference);
        const listed = result.stderr.split("\n").filter((line) => /^ {2}\S.* {2}(replaced|created)$/.test(line)).length;
        expect(listed).toBe(changed);
        if (point === "file:2") expect(changed).toBe(2);
        else expect(changed).toBe(Object.keys(reference.files).length);
        expect(rddEntries(project.root)).toEqual(["manifest.json"]);

        const h = project.home;
        const preview = await rdd(["update", "--cwd", project.root], h);
        expect(preview.code).toBe(0);
        const rerun = await rdd(["update", "--cwd", project.root, "--confirm", identifierIn(preview.stdout)], h);
        expect(rerun.code, rerun.stderr).toBe(0);
        expect(managedState(project.root, project.files)).toEqual(reference);
      });
    }

    it(`${signal} after the manifest was replaced (the commit point passed): success, exit 0, the new manifest, nothing left`, async () => {
      const reference = await referenceState();
      const project = await earlierClaudeProject();
      const scratch = tempDir("rdd-cli-up-hs-");
      const paused = startPausedUpdate(project.root, "after-manifest", path.join(scratch, "reached"), project.home, ["--confirm", project.identifier]);
      await reached(paused);
      paused.child.kill(signal);
      const result = await finish(paused.child);
      expect(result).toMatchObject({ code: 0, signal: null });
      expect(result.stderr).toBe("");
      expect(result.stdout).toMatch(/^Updated: methodology 1\.0\.0 to 2\.3\.0: /m);
      expect(managedState(project.root, project.files)).toEqual(reference);
      expect(rddEntries(project.root)).toEqual(["manifest.json"]);
    });
  }
});

describe("SIGKILL at each point leaves the documented state and no Toolkit assessment removes it (FR-013, FR-015, AC-028)", () => {
  async function killed(point: string): Promise<{ project: Awaited<ReturnType<typeof earlierClaudeProject>>; reference: ManagedState; state: ManagedState }> {
    const reference = await referenceState();
    const project = await earlierClaudeProject();
    const scratch = tempDir("rdd-cli-up-hs-");
    const paused = startPausedUpdate(project.root, point, path.join(scratch, "reached"), project.home, ["--confirm", project.identifier]);
    await reached(paused);
    paused.child.kill("SIGKILL");
    const result = await finish(paused.child);
    expect(result.signal).toBe("SIGKILL");
    return { project, reference, state: managedState(project.root, project.files) };
  }

  it("at lock-written: no lock, the lock's temporary file remains, the old manifest stands, the next confirmed run proceeds, and `rdd validate` lists the temporary", async () => {
    const { project, reference, state } = await killed("lock-written");
    expect(rddEntries(project.root)).not.toContain("update.lock");
    expect(temporaryNames(project.root)).toHaveLength(1);
    expect(state).toEqual(project.before);
    const validated = await rdd(["validate", "--cwd", project.root], project.home);
    expect(validated.stdout).toContain(`.rdd/${temporaryNames(project.root)[0]}`);
    expect(validated.stdout).toContain("temporary-file-present");
    expect(validated.stdout).toContain("rdd init, rdd adopt or rdd update");
    const next = await rdd(["update", "--cwd", project.root, "--confirm", project.identifier], project.home);
    expect(next.code, next.stderr).toBe(0);
    expect(managedState(project.root, project.files)).toEqual(reference);
    expect(temporaryNames(project.root)).toHaveLength(1);
  });

  it("at lock-published: the lock and its temporary file remain, the next confirmed run is refused and removes nothing, and removing the lock by hand restores the ability to update", async () => {
    const { project, reference, state } = await killed("lock-published");
    expect(rddEntries(project.root)).toContain("update.lock");
    expect(state).toEqual(project.before);
    const before = stableSnapshot(project.root);
    const refused = await rdd(["update", "--cwd", project.root, "--confirm", project.identifier], project.home);
    expect(refused.code).toBe(1);
    expect(refused.stderr).toContain('a confirmed update cannot start because ".rdd/update.lock" exists');
    expect(refused.stderr).toContain("the Toolkit cannot tell which");
    expect(stableSnapshot(project.root)).toEqual(before);
    rmSync(path.join(project.root, ".rdd", "update.lock"));
    const next = await rdd(["update", "--cwd", project.root, "--confirm", project.identifier], project.home);
    expect(next.code, next.stderr).toBe(0);
    expect(managedState(project.root, project.files)).toEqual(reference);
  });

  it("at file:2: every file is entirely old or entirely new, the old manifest stands, the lock and the prepared temporary files remain; recovery by hand and a rerun converge", async () => {
    const { project, reference, state } = await killed("file:2");
    for (const [file, digest] of Object.entries(state.files)) expect([project.before.files[file], reference.files[file]], file).toContain(digest);
    expect(updatedCount(state, reference)).toBe(2);
    expect(state.manifest).toBe(project.before.manifest);
    expect(rddEntries(project.root)).toContain("update.lock");
    expect(temporaryNames(project.root).length).toBeGreaterThan(1);
    const preview = await rdd(["update", "--cwd", project.root], project.home);
    expect(preview.code).toBe(0);
    expect(preview.stdout).toContain('Note: ".rdd/update.lock" exists. A confirmed update will be refused while it exists; see "rdd update --help".');
    const refused = await rdd(["update", "--cwd", project.root, "--confirm", identifierIn(preview.stdout)], project.home);
    expect(refused.code).toBe(1);
    expect(existsSync(path.join(project.root, ".rdd", "update.lock"))).toBe(true);
    rmSync(path.join(project.root, ".rdd", "update.lock"));
    const again = await rdd(["update", "--cwd", project.root], project.home);
    const done = await rdd(["update", "--cwd", project.root, "--confirm", identifierIn(again.stdout)], project.home);
    expect(done.code, done.stderr).toBe(0);
    expect(managedState(project.root, project.files)).toEqual(reference);
    // The leftovers of the killed run are reported by `rdd validate` and removed by nothing else.
    expect(temporaryNames(project.root).length).toBeGreaterThan(1);
  });

  it("at before-manifest: every file is new, the old manifest stands, the lock remains", async () => {
    const { project, reference, state } = await killed("before-manifest");
    expect(updatedCount(state, reference)).toBe(Object.keys(reference.files).length);
    expect(state.manifest).toBe(project.before.manifest);
    expect(rddEntries(project.root)).toContain("update.lock");
  });

  it("at after-manifest: the new manifest stands, the lock remains, and the next run is up to date with the lock notice", async () => {
    const { project, reference, state } = await killed("after-manifest");
    expect(state).toEqual(reference);
    expect(rddEntries(project.root)).toContain("update.lock");
    const next = await rdd(["update", "--cwd", project.root], project.home);
    expect(next.code).toBe(0);
    expect(next.stdout).toBe(`Project root: ${project.root}\nAlready up to date with methodology 2.3.0. Nothing was changed.\nNote: ".rdd/update.lock" exists. A confirmed update will be refused while it exists; see "rdd update --help".\n`);
  });
});
