import { createHash } from "node:crypto";
import { spawn } from "node:child_process";
import type { ChildProcess } from "node:child_process";
import { existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, realpathSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import { listMethodologyResources, readMethodologyResource, readProjectManifest } from "@rdd-toolkit/core";
import { maskCreatedDay, snapshot, tempDir, write } from "./init-helpers.js";
import { agentExecutable, agentRecords, alive, binPath, cleanEnv, exec, execWithInput, finish, fsTracePath, mockExecutable, runUnderPty, signalAgentExecutable, signalsReceived, startPausedInit, waitForFile } from "./process-helpers.js";
import type { Finished } from "./process-helpers.js";

vi.setConfig({ testTimeout: 120_000 });

const sha = (bytes: Uint8Array): string => createHash("sha256").update(bytes).digest("hex");

/** The pointer bytes decided by the Product Owner (Story 009, D-14): four imports, each followed by one LF (84 bytes). */
const POINTER_HEX =
  "404147454e54532e6d640a40444556454c4f504d454e545f4d4554484f444f4c4f47592e6d640a4050524f445543545f4d4554484f444f4c4f47592e6d640a40544553545f4d4554484f444f4c4f47592e6d640a";

interface Distributed {
  path: string;
  kind: string;
  bytes: Uint8Array;
}

/** Everything the methodology distributes, read through Core. No test names a skill or counts them. */
async function distributed(): Promise<Distributed[]> {
  const listed = await listMethodologyResources();
  return Promise.all(listed.map(async (r) => ({ path: r.path, kind: r.kind, bytes: await readMethodologyResource(r.path) })));
}

/** A home directory seeded with canary files that no command may open, print or change. */
function canaryHome(): string {
  const home = tempDir("rdd-cli-sc-home-");
  write(home, ".claude/.credentials.json", '{"canary":"CANARY-CREDENTIAL-VALUE"}\n');
  write(home, ".claude.json", '{"canary":"CANARY-CONFIG-VALUE"}\n');
  return home;
}

function rdd(args: string[], options: { home: string; cwd?: string; path?: string; trace?: string; extraEnv?: Record<string, string> }): Promise<Finished> {
  const env = cleanEnv({
    HOME: options.home,
    USERPROFILE: options.home,
    CANARY_ENV: "CANARY-ENV-VALUE",
    ...(options.path === undefined ? { PATH: "/nonexistent-directory" } : { PATH: options.path }),
    ...(options.trace === undefined ? {} : { RDD_FS_TRACE: options.trace }),
    ...(options.extraEnv ?? {}),
  });
  const nodeArguments = options.trace === undefined ? [binPath, ...args] : ["--import", fsTracePath, binPath, ...args];
  return exec(process.execPath, nodeArguments, { cwd: options.cwd, env, viaNode: false });
}

/** The entries of a tree, directories ending in `/`, sorted. */
function listing(root: string): string[] {
  const out: string[] = [];
  const walk = (directory: string): void => {
    for (const entry of readdirSync(directory)) {
      const full = path.join(directory, entry);
      const relative = path.relative(root, full).split(path.sep).join("/");
      if (lstatSync(full).isDirectory()) {
        out.push(`${relative}/`);
        walk(full);
      } else out.push(relative);
    }
  };
  walk(root);
  return out.sort();
}

const normalize = (text: string, root: string): string => text.split(root).join("<root>");

/** The entries a preview lists, as `[action, label, integration]`. */
function planned(stdout: string): Array<[string, string, string | undefined]> {
  return [...stdout.matchAll(/^ {2}(create|unchanged|conflict) +(\S+?)(?: \(([a-z-]+)\))?(?::.*)?$/gm)].map((m) => [m[1] ?? "", m[2] ?? "", m[3]]);
}

function treeBytes(root: string): Map<string, string> {
  return new Map(listing(root).filter((n) => !n.endsWith("/")).map((n) => [n, sha(maskCreatedDay(n, readFileSync(path.join(root, ...n.split("/")))))]));
}

describe("SC-001: initialize with Claude Code on a machine without Claude Code, then rerun [Happy Path]", () => {
  it("previews, initializes exactly the preview, and never runs a claude on the search path", async () => {
    const home = canaryHome();
    const homeBefore = snapshot(home);
    const [T, U, plain] = [tempDir(), tempDir(), tempDir()];
    const everything = await distributed();
    const skills = everything.filter((r) => r.kind === "skill");
    expect(skills.length).toBeGreaterThan(0);

    // Step 1: the preview lists every core entry and the attributed integration entries; T is unchanged.
    const preview = await rdd(["--cwd", T, "init", "--agent", "claude-code", "--dry-run"], { home });
    expect(preview.code).toBe(0);
    expect(preview.stderr).toBe("");
    const entries = planned(preview.stdout);
    const attributed = entries.filter(([, , id]) => id === "claude-code").map(([, label]) => label);
    expect(attributed).toEqual(expect.arrayContaining([".claude/", ".claude/skills/", "CLAUDE.md", ...skills.map((s) => s.path)]));
    for (const skill of skills) for (const directory of skill.path.split("/").slice(0, -1).map((_, i, parts) => `${parts.slice(0, i + 1).join("/")}/`)) expect(attributed).toContain(directory);
    for (const core of everything.filter((r) => r.kind !== "skill")) expect(entries.map(([, label]) => label)).toContain(core.path);
    expect(entries.filter(([, , id]) => id === undefined).every(([, label]) => !label.startsWith(".claude"))).toBe(true);
    expect(snapshot(T)).toEqual([]);

    // Step 2: T holds exactly the previewed entries, byte-identical, with a valid manifest.
    const real = await rdd(["--cwd", T, "init", "--agent", "claude-code"], { home });
    expect(real.code).toBe(0);
    expect(real.stderr).toBe("");
    expect(listing(T)).toEqual(entries.map(([, label]) => label).sort());
    for (const skill of skills) expect(readFileSync(path.join(T, ...skill.path.split("/"))).equals(Buffer.from(skill.bytes)), skill.path).toBe(true);
    expect(readFileSync(path.join(T, "CLAUDE.md")).toString("hex")).toBe(POINTER_HEX);

    await rdd(["--cwd", plain, "init"], { home });
    const manifest = await readProjectManifest(T);
    const plainManifest = await readProjectManifest(plain);
    if (manifest.status !== "valid" || plainManifest.status !== "valid") throw new Error("expected valid manifests");
    expect(manifest.manifest.formatVersion).toBe(1);
    expect(manifest.manifest.resources).toEqual(plainManifest.manifest.resources);
    expect(manifest.manifest.integrations.map((i) => i.id)).toEqual(["claude-code"]);
    const recorded = manifest.manifest.integrations[0]?.resources ?? [];
    expect(recorded.map((r) => [r.path, r.kind])).toEqual([
      ...skills.map((s) => [s.path, "skill"]),
      ["CLAUDE.md", "template"],
    ].sort((a, b) => (a[0] ?? "") < (b[0] ?? "") ? -1 : 1));
    for (const resource of recorded) {
      const bytes = readFileSync(path.join(T, ...resource.path.split("/")));
      expect([resource.size, resource.sha256], resource.path).toEqual([bytes.length, sha(bytes)]);
    }
    // Every relative link of an installed skill that leaves its folder resolves to an installed root document.
    for (const skill of skills) {
      const text = Buffer.from(skill.bytes).toString("utf8");
      for (const link of text.matchAll(/\]\((\.\.\/\.\.\/\.\.\/[^)#\s]+)/g)) {
        const target = path.resolve(path.join(T, ...skill.path.split("/").slice(0, -1)), link[1] ?? "");
        expect(existsSync(target), `${skill.path} links to ${link[1]}`).toBe(true);
        expect(path.relative(T, target).startsWith(".."), `${link[1]} stays inside the project`).toBe(false);
      }
    }

    // Step 3: a plain rerun is "already initialized". Step 4: --agent for an integration that is already fully installed changes nothing (Story v3/002, FR-005).
    const again = await rdd(["--cwd", T, "init"], { home });
    expect(again.code).toBe(0);
    expect(again.stdout).toContain("Already initialized with methodology");
    const initialized = snapshot(T);
    const repeated = await rdd(["--cwd", T, "init", "--agent", "claude-code"], { home });
    expect(repeated).toMatchObject({ code: 0, stderr: "" });
    expect(repeated.stdout).toContain("and integration claude-code. Nothing was changed.");
    expect(snapshot(T)).toEqual(initialized);

    // Step 5: the same runs with a tripwire `claude` first on the search path give identical results and never run it.
    const record = path.join(tempDir("rdd-cli-sc-record-"), "tripwire.log");
    const bin = mockExecutable("claude", record, { version: "9.9.9 (Claude Code)" });
    const previewB = await rdd(["--cwd", U, "init", "--agent", "claude-code", "--dry-run"], { home, path: `${bin}:/usr/bin:/bin` });
    expect(previewB.code).toBe(0);
    expect(normalize(previewB.stdout, U)).toBe(normalize(preview.stdout, T));
    const realB = await rdd(["--cwd", U, "init", "--agent", "claude-code"], { home, path: `${bin}:/usr/bin:/bin` });
    expect(realB.code).toBe(0);
    expect(normalize(realB.stdout, U)).toBe(normalize(real.stdout, T));
    expect(listing(U)).toEqual(listing(T));
    expect(treeBytes(U)).toEqual(treeBytes(T));
    expect(readFileSync(path.join(U, ".rdd", "manifest.json")).equals(readFileSync(path.join(T, ".rdd", "manifest.json")))).toBe(true);
    expect(existsSync(record), "the tripwire executable was run").toBe(false);

    expect(snapshot(home)).toEqual(homeBefore);
    for (const text of [preview.stdout, real.stdout, again.stdout, repeated.stdout]) expect(text).not.toMatch(/CANARY/);
  });
});

describe("SC-003: existing user .claude content is preserved [Edge Case]", () => {
  it("keeps every user entry untouched and unread, leaves identical files alone and records them", async () => {
    const home = canaryHome();
    const T = tempDir();
    const everything = await distributed();
    const skills = everything.filter((r) => r.kind === "skill");
    const identical = skills[0];
    if (identical === undefined) throw new Error("the methodology distributes no skill");
    // Precondition: the 1.0.0-named user skill is not one of the current skills.
    const oldName = ".claude/skills/plan/SKILL.md";
    expect(skills.map((s) => s.path)).not.toContain(oldName);

    write(T, ".claude/settings.local.json", '{"canary":"USER-SETTINGS"}\n');
    for (let i = 0; i < 3000; i++) write(T, `.claude/skills/user-${String(i).padStart(4, "0")}/SKILL.md`, `---\nname: user-${i}\n---\n`);
    write(T, oldName, "---\nname: plan\n---\nthe user's own plan skill\n");
    write(T, identical.path, identical.bytes);
    write(T, "CLAUDE.md", Buffer.from(POINTER_HEX, "hex"));

    const userEntries = (): string[] => snapshot(T).filter((l) => /^\.claude\/(settings\.local\.json|skills\/(user-|plan\/))/.test(l));
    const identicalPaths = [identical.path, "CLAUDE.md"];
    const stat = (p: string): string => {
      const s = lstatSync(path.join(T, p));
      return `${s.ino}|${s.mtimeMs}|${s.mode}`;
    };
    const watched = [".claude", ".claude/skills", identical.path, "CLAUDE.md", ".claude/settings.local.json", oldName];
    const before = Object.fromEntries(watched.map((p) => [p, stat(p)]));
    const userBefore = userEntries();

    const traceDir = tempDir("rdd-cli-sc-trace-");
    const planPaths = new Set<string>();

    // Step 1: the preview.
    const previewTrace = path.join(traceDir, "preview.jsonl");
    const preview = await rdd(["--cwd", T, "init", "--agent", "claude-code", "--dry-run"], { home, trace: previewTrace });
    expect(preview.code).toBe(0);
    const entries = planned(preview.stdout);
    for (const [, label] of entries) planPaths.add(label.replace(/\/$/, ""));
    const action = (label: string): string | undefined => entries.find(([, l]) => l === label)?.[0];
    expect([action(".claude/"), action(".claude/skills/"), action(identical.path), action("CLAUDE.md")]).toEqual(["unchanged", "unchanged", "unchanged", "unchanged"]);
    expect(entries.find(([, l]) => l === `${identical.path.split("/").slice(0, -1).join("/")}/`)?.[0]).toBe("unchanged");
    for (const skill of skills.slice(1)) expect(action(skill.path), skill.path).toBe("create");
    for (const label of [".claude/", ".claude/skills/", identical.path, "CLAUDE.md"]) expect(entries.find(([, l]) => l === label)?.[2]).toBe("claude-code");
    expect(userEntries()).toEqual(userBefore);

    // Step 2: the real run.
    const realTrace = path.join(traceDir, "real.jsonl");
    const real = await rdd(["--cwd", T, "init", "--agent", "claude-code"], { home, trace: realTrace });
    expect(real.code).toBe(0);
    for (const p of [".claude", ".claude/skills"]) expect(stat(p).split("|")[0] ?? "", p).toBe(before[p]?.split("|")[0]);
    for (const p of [".claude", ".claude/skills"]) expect(stat(p).split("|")[2], p).toBe(before[p]?.split("|")[2]);
    for (const p of [...identicalPaths, ".claude/settings.local.json", oldName]) expect(stat(p), `${p} is not rewritten`).toBe(before[p]);
    expect(userEntries()).toEqual(userBefore);
    expect(real.stdout).toContain(`  ${identical.path} (claude-code)\n`);
    expect(real.stdout.split("Unchanged:")[1] ?? "").toContain(`${identical.path} (claude-code)`);

    // The access trace: below .claude/ only the planned paths and names-only listings of existing directories that receive an entry.
    const existingDirectories = new Set([".claude", ".claude/skills", identical.path.split("/").slice(0, -1).join("/")]);
    for (const file of [previewTrace, realTrace]) {
      const events = readFileSync(file, "utf8").trim().split("\n").map((l) => JSON.parse(l) as { operation: string; path: string });
      const under = events.filter((e) => e.path.startsWith(`${T}${path.sep}.claude`) || e.path === path.join(T, ".claude"));
      expect(under.length).toBeGreaterThan(0);
      const listings = new Map<string, number>();
      for (const event of under) {
        const relative = path.relative(T, event.path).split(path.sep).join("/");
        expect(relative, `${event.operation} ${relative}`).not.toMatch(/user-\d|\/plan(\/|$)|settings\.local/);
        if (/^(readdir|opendir)$/.test(event.operation)) {
          expect(existingDirectories.has(relative) || relative === "", `listing of ${relative}`).toBe(true);
          listings.set(relative, (listings.get(relative) ?? 0) + 1);
        } else if (!planPaths.has(relative) && !relative.includes(".rdd/init-")) {
          throw new Error(`${event.operation} touched an unplanned path below .claude: ${relative}`);
        }
      }
      for (const [directory, count] of listings) expect(count, `${directory} is listed at most twice`).toBeLessThanOrEqual(2);
      for (const directory of existingDirectories) expect(listings.has(directory), `${directory} is listed`).toBe(true);
    }

    // The manifest records the identical files and none of the user's.
    const manifest = await readProjectManifest(T);
    if (manifest.status !== "valid") throw new Error("expected a valid manifest");
    const recorded = (manifest.manifest.integrations[0]?.resources ?? []).map((r) => r.path);
    expect(recorded).toEqual(expect.arrayContaining([identical.path, "CLAUDE.md"]));
    expect(recorded).not.toContain(oldName);
    expect(recorded.some((p) => /user-\d/.test(p))).toBe(false);
    expect(listing(T).filter((n) => /\.claude\/skills\/user-\d/.test(n)).length).toBe(6000);
  });
});

describe("SC-004: interrupted initialization with an integration, then recovery [Offline / Cross-Cutting]", () => {
  const tree = (root: string): string[] => listing(root);

  async function reference(home: string): Promise<{ names: string[]; bytes: Map<string, string> }> {
    const root = tempDir();
    expect((await rdd(["--cwd", root, "init", "--agent", "claude-code"], { home })).code).toBe(0);
    return { names: tree(root), bytes: treeBytes(root) };
  }

  for (const signal of ["SIGINT", "SIGTERM"] as const) {
    it(`${signal} after the first integration skill file is published: the interruption outcome, nothing partial, and a rerun converges`, async () => {
      const home = canaryHome();
      const [T, scratch] = [tempDir(), tempDir("rdd-cli-sc-handshake-")];
      const skills = (await distributed()).filter((r) => r.kind === "skill").map((r) => r.path).sort();
      // Step 1: pause after the second integration file's temporary file is written, so the first one is published.
      const paused = startPausedInit(T, "temp:2", path.join(scratch, "reached"), home, ["--agent", "claude-code"]);
      await paused.reached;
      paused.child.kill(signal);
      const result = await finish(paused.child);
      if (signal === "SIGINT") expect(result).toMatchObject({ code: 130, signal: null });
      else expect(result).toMatchObject({ code: null, signal: "SIGTERM" });
      expect(result.stderr).toContain("rdd: error: initialization was interrupted\n");
      expect(result.stderr).toContain("Created before the interruption:\n");
      expect(result.stderr).toContain(`  ${skills[0]} (claude-code)\n`);
      expect(result.stderr).toContain(`${"No manifest was written by this run."}`);
      expect(result.stdout).toBe("");

      // Step 2: nothing partial under a final name, no manifest, no run-owned temporary file.
      const names = tree(T);
      expect(names.filter((n) => n.endsWith(".tmp"))).toEqual([]);
      expect(names).not.toContain(".rdd/manifest.json");
      const all = await distributed();
      for (const resource of all) {
        const file = path.join(T, ...resource.path.split("/"));
        if (existsSync(file)) expect(readFileSync(file).equals(Buffer.from(resource.bytes)), `${resource.path} is complete`).toBe(true);
      }
      expect(existsSync(path.join(T, skills[0] ?? ""))).toBe(true);
      expect(existsSync(path.join(T, skills[1] ?? "x"))).toBe(false);

      // Step 3: a rerun completes; the entries the interrupted run created are now unchanged.
      const rerun = await rdd(["--cwd", T, "init", "--agent", "claude-code"], { home });
      expect(rerun.code).toBe(0);
      expect(rerun.stdout.split("Unchanged:")[1] ?? "").toContain(`${skills[0]} (claude-code)`);
      const clean = await reference(home);
      expect(tree(T)).toEqual(clean.names);
      expect(treeBytes(T)).toEqual(clean.bytes);
    });
  }
});

describe("SC-002: check availability and start Claude Code with a methodology command [Happy Path]", () => {
  it("lists the agent, starts it in the project root with the prompt and stdin, and maps its exit status", async () => {
    const home = canaryHome();
    const homeBefore = snapshot(home);
    const base = tempDir();
    const P = path.join(base, "proyecto ñandú ✓");
    mkdirSync(P);
    expect((await rdd(["--cwd", P, "init", "--agent", "claude-code"], { home })).code).toBe(0);
    const projectBefore = snapshot(P);

    const record = path.join(tempDir("rdd-cli-sc-record-"), "record.jsonl");
    const okBin = agentExecutable({ record, version: "9.9.9 (Claude Code)", readInput: true });
    const env = (searchPath: string): NodeJS.ProcessEnv => cleanEnv({ HOME: home, USERPROFILE: home, PATH: `${searchPath}:/usr/bin:/bin`, CANARY_ENV: "CANARY-ENV-VALUE" });

    // Step 1
    const agents = await exec(process.execPath, [binPath, "agents"], { env: env(okBin), viaNode: false });
    expect(agents).toMatchObject({ code: 0, stdout: "claude-code  Claude Code   available    9.9.9 (Claude Code)\ncodex        OpenAI Codex  not found\n", stderr: "" });
    expect(snapshot(P)).toEqual(projectBefore);
    expect(snapshot(home)).toEqual(homeBefore);

    // Step 2
    const prompt = "/rdd-specify Add a login page";
    const started = await execWithInput(process.execPath, [binPath, "--cwd", P, "agent", "claude-code", "--prompt", prompt], { env: env(okBin), input: "hello\n", viaNode: false });
    expect(started).toMatchObject({ code: 0, signal: null, stdout: "MARK-OUT\n", stderr: "MARK-ERR\n" });
    const [seen] = agentRecords(record);
    expect(seen?.cwd).toBe(realpathSync(P));
    expect(seen?.argv).toEqual(["--", prompt]);
    expect(seen?.input).toBe("hello\n");
    expect(seen?.env["CANARY_ENV"]).toBe("CANARY-ENV-VALUE");
    const expectedEnv = env(okBin);
    expect(Object.keys(seen?.env ?? {}).sort()).toEqual(Object.keys(expectedEnv).filter((k) => expectedEnv[k] !== undefined).sort());
    expect(seen?.env["PATH"]).toBe(expectedEnv["PATH"]);

    // Step 3
    const failRecord = path.join(tempDir("rdd-cli-sc-record-"), "record.jsonl");
    const failBin = agentExecutable({ record: failRecord, version: "9.9.9 (Claude Code)", exit: 3 });
    const failed = await exec(process.execPath, [binPath, "--cwd", P, "agent", "claude-code"], { env: env(failBin), viaNode: false });
    expect(failed).toMatchObject({ code: 1, stdout: "MARK-OUT\n", stderr: "MARK-ERR\nrdd: error: Claude Code exited with status 3\n" });
    expect(agentRecords(failRecord).map((r) => r.argv)).toEqual([[]]);

    expect(snapshot(P)).toEqual(projectBefore);
    expect(snapshot(home)).toEqual(homeBefore);
  });
});

describe("SC-005: conflicts, invalid selections and blocked starts [Guard]", () => {
  it("refuses conflicts and bad input before anything runs, then initializes, and only ever runs the version query", async () => {
    const home = canaryHome();
    const T = tempDir();
    const keep = tempDir("rdd-cli-sc-moved-");
    const skills = (await distributed()).filter((r) => r.kind === "skill").map((r) => r.path).sort();
    const first = skills[0] ?? "";
    expect(first).not.toBe("");
    write(T, "CLAUDE.md", "the user's own instructions\n");
    write(T, first, "a differing file\n");

    const tripwire = path.join(tempDir("rdd-cli-sc-record-"), "tripwire.log");
    const tripwireBin = mockExecutable("claude", tripwire);
    const withTripwire = `${tripwireBin}:/usr/bin:/bin`;
    const before = snapshot(T);

    // Step 1
    const conflict = await rdd(["--cwd", T, "init", "--agent", "claude-code"], { home, path: withTripwire });
    expect(conflict.code).toBe(1);
    expect(conflict.stdout).toBe("");
    expect(conflict.stderr).toContain("CLAUDE.md (claude-code): a file with different content exists");
    expect(conflict.stderr).toContain(`${first} (claude-code): a file with different content exists`);
    expect(snapshot(T)).toEqual(before);

    // Step 2
    for (const [value, message] of [
      ["Claude-Code", 'unknown integration id "Claude-Code"; supported: claude-code, codex'],
      ["claude-code,claude-code", 'integration id "claude-code" was specified more than once'],
      ["", 'option "--agent" requires at least one integration id'],
    ] as const) {
      const result = await rdd(["--cwd", T, "init", "--agent", value], { home, path: withTripwire });
      expect(result, value).toMatchObject({ code: 2, stdout: "" });
      expect(result.stderr).toBe(`rdd: error: ${message}\nRun "rdd init --help" for usage.\n`);
    }
    expect(snapshot(T)).toEqual(before);

    // Step 3: still uninitialized.
    const uninitialized = await rdd(["--cwd", T, "agent", "claude-code"], { home, path: withTripwire });
    expect(uninitialized).toMatchObject({ code: 1, stdout: "", stderr: "rdd: error: the working directory is not an initialized RDD project\n" });

    // Step 4: move both user files away, then initialize.
    renameSync(path.join(T, "CLAUDE.md"), path.join(keep, "CLAUDE.md"));
    renameSync(path.join(T, ".claude"), path.join(keep, ".claude"));
    const initialized = await rdd(["--cwd", T, "init", "--agent", "claude-code"], { home, path: withTripwire });
    expect(initialized.code).toBe(0);
    expect(existsSync(path.join(T, ".rdd", "manifest.json"))).toBe(true);

    // Step 5
    const refusedPrompt = await rdd(["--cwd", T, "agent", "claude-code", "--prompt", "update"], { home, path: withTripwire });
    expect(refusedPrompt.code).toBe(2);
    expect(refusedPrompt.stderr).not.toContain("update");
    expect(refusedPrompt.stderr).toContain("a prompt that is a single lowercase word is refused to protect against Claude Code subcommand dispatch");
    const unknown = await rdd(["--cwd", T, "agent", "nope"], { home, path: withTripwire });
    expect(unknown).toMatchObject({ code: 2, stdout: "" });
    expect(unknown.stderr).toBe('rdd: error: unknown integration id "nope"; supported: claude-code, codex\nRun "rdd agent --help" for usage.\n');
    expect(existsSync(tripwire), "steps 1 to 5 ran the executable").toBe(false);

    // Step 6: an executable whose version query fails blocks the start; only the version query ever runs.
    const failingRecord = path.join(tempDir("rdd-cli-sc-record-"), "failing.log");
    const failingBin = mockExecutable("claude", failingRecord, { status: 1 });
    const blocked = await rdd(["--cwd", T, "agent", "claude-code"], { home, path: `${failingBin}:/usr/bin:/bin` });
    expect(blocked).toMatchObject({ code: 1, stdout: "", stderr: "rdd: error: Claude Code is not available: the version query failed\n" });
    expect(readFileSync(failingRecord, "utf8")).toBe("--version\n");
    expect(existsSync(tripwire)).toBe(false);
  });
});

describe("SC-006: interrupting a running agent [Edge Case]", () => {
  const SYSTEM_PATH = "/usr/bin:/bin";

  async function project(home: string): Promise<string> {
    const P = tempDir();
    expect((await rdd(["--cwd", P, "init", "--agent", "claude-code"], { home })).code).toBe(0);
    return P;
  }

  const env = (home: string, bin: string): NodeJS.ProcessEnv => cleanEnv({ HOME: home, USERPROFILE: home, PATH: `${bin}:${SYSTEM_PATH}` });
  const readyOf = (state: string): { pid: number; ppid: number; stdinIsTTY: boolean; stdoutIsTTY: boolean } =>
    JSON.parse(readFileSync(path.join(state, "ready.json"), "utf8")) as { pid: number; ppid: number; stdinIsTTY: boolean; stdoutIsTTY: boolean };
  const pause = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

  /** `rdd` without a controlling terminal: a new session (detached), so there is no terminal to deliver an interrupt. */
  function withoutTerminal(P: string, environment: NodeJS.ProcessEnv): { child: ChildProcess; done: Promise<Finished> } {
    const child = spawn(process.execPath, [binPath, "--cwd", P, "agent", "claude-code"], { detached: true, env: environment, stdio: ["ignore", "pipe", "pipe"] });
    return { child, done: finish(child) };
  }

  it("step 1: a typed interrupt reaches the agent exactly once, the Toolkit exits 130 after it ended, and the agent saw terminals", async () => {
    const home = canaryHome();
    const [P, state] = [await project(home), tempDir("rdd-cli-sc-state-")];
    const bin = signalAgentExecutable({ state, mode: "die" });
    const pty = runUnderPty([process.execPath, binPath, "--cwd", P, "agent", "claude-code"], { env: env(home, bin) });
    await waitForFile(path.join(state, "ready.json"));
    const ready = readyOf(state);
    expect([ready.stdinIsTTY, ready.stdoutIsTTY]).toEqual([true, true]);
    pty.type("\x03");
    const result = await pty.ended;
    expect(signalsReceived(state)).toEqual(["SIGINT"]);
    expect(result.status).toBe(130);
    expect(alive(ready.pid)).toBe(false);
  });

  it("step 2: an agent that handles the interrupt and keeps running gets it once; the Toolkit keeps waiting and exits 0 only after the agent ended", async () => {
    const home = canaryHome();
    const [P, state] = [await project(home), tempDir("rdd-cli-sc-state-")];
    const bin = signalAgentExecutable({ state, mode: "keep" });
    const pty = runUnderPty([process.execPath, binPath, "--cwd", P, "agent", "claude-code"], { env: env(home, bin) });
    await waitForFile(path.join(state, "ready.json"));
    const ready = readyOf(state);
    pty.type("\x03");
    await pause(500);
    expect(signalsReceived(state)).toEqual(["SIGINT"]);
    expect(alive(ready.ppid), "the Toolkit is still waiting for the agent").toBe(true);
    expect(alive(ready.pid)).toBe(true);
    writeFileSync(path.join(state, "release"), "");
    const result = await pty.ended;
    expect(result.status).toBe(0);
    expect(alive(ready.pid)).toBe(false);
    expect(signalsReceived(state)).toEqual(["SIGINT"]);
  });

  it("step 3: without a terminal, SIGINT sent to the Toolkit alone reaches the agent exactly once; exit 130", async () => {
    const home = canaryHome();
    const [P, state] = [await project(home), tempDir("rdd-cli-sc-state-")];
    const bin = signalAgentExecutable({ state, mode: "die" });
    const { child, done } = withoutTerminal(P, env(home, bin));
    await waitForFile(path.join(state, "ready.json"));
    const ready = readyOf(state);
    child.kill("SIGINT");
    const result = await done;
    expect(signalsReceived(state)).toEqual(["SIGINT"]);
    expect(result).toMatchObject({ code: 130, signal: null });
    expect(alive(ready.pid)).toBe(false);
  });

  it("step 4: without a terminal, SIGTERM sent to the Toolkit alone reaches the agent exactly once; the Toolkit ends terminated by SIGTERM after stderr drained", async () => {
    const home = canaryHome();
    const [P, state] = [await project(home), tempDir("rdd-cli-sc-state-")];
    const bin = signalAgentExecutable({ state, mode: "die" });
    const { child, done } = withoutTerminal(P, env(home, bin));
    await waitForFile(path.join(state, "ready.json"));
    const ready = readyOf(state);
    child.kill("SIGTERM");
    const result = await done;
    expect(signalsReceived(state)).toEqual(["SIGTERM"]);
    expect(result).toMatchObject({ code: null, signal: "SIGTERM" });
    expect(result.stderr).toBe("rdd: error: Claude Code ended after an interruption (SIGTERM)\n");
    expect(alive(ready.pid)).toBe(false);
  });

  it("step 5: with a terminal, SIGTERM sent to the Toolkit alone reaches the agent exactly once; the Toolkit ends terminated by SIGTERM", async () => {
    const home = canaryHome();
    const [P, state] = [await project(home), tempDir("rdd-cli-sc-state-")];
    const bin = signalAgentExecutable({ state, mode: "die" });
    const pty = runUnderPty([process.execPath, binPath, "--cwd", P, "agent", "claude-code"], { env: env(home, bin) });
    await waitForFile(path.join(state, "ready.json"));
    const ready = readyOf(state);
    process.kill(ready.ppid, "SIGTERM");
    const result = await pty.ended;
    expect(signalsReceived(state)).toEqual(["SIGTERM"]);
    expect(result.status, "terminated by SIGTERM (128 + 15)").toBe(143);
    expect(alive(ready.pid)).toBe(false);
  });

  it("step 6: an interrupt while the version query runs starts nothing, ends the query and ends the run as interrupted", async () => {
    const home = canaryHome();
    const P = await project(home);

    // With a terminal: the interrupt character.
    const typedState = tempDir("rdd-cli-sc-state-");
    const typedBin = signalAgentExecutable({ state: typedState, mode: "keep", blockVersion: true });
    const pty = runUnderPty([process.execPath, binPath, "--cwd", P, "agent", "claude-code"], { env: env(home, typedBin) });
    await waitForFile(path.join(typedState, "version-started"));
    const typedQuery = Number(readFileSync(path.join(typedState, "version-started"), "utf8"));
    pty.type("\x03");
    expect((await pty.ended).status).toBe(130);
    expect(existsSync(path.join(typedState, "ready.json")), "the agent was started").toBe(false);
    expect(alive(typedQuery), "the query is still running").toBe(false);

    // Without a terminal: SIGTERM to the Toolkit alone.
    const state = tempDir("rdd-cli-sc-state-");
    const bin = signalAgentExecutable({ state, mode: "keep", blockVersion: true });
    const { child, done } = withoutTerminal(P, env(home, bin));
    await waitForFile(path.join(state, "version-started"));
    const query = Number(readFileSync(path.join(state, "version-started"), "utf8"));
    child.kill("SIGTERM");
    const result = await done;
    expect(result).toMatchObject({ code: null, signal: "SIGTERM" });
    expect(result.stderr).toBe("rdd: error: Claude Code was not started: the run was interrupted (SIGTERM)\n");
    expect(existsSync(path.join(state, "ready.json"))).toBe(false);
    expect(alive(query)).toBe(false);
  });
});
