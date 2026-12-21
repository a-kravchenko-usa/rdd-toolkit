import { spawn } from "node:child_process";
import { chmodSync, existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, symlinkSync } from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import { listMethodologyResources, readMethodologyResource } from "@rdd-toolkit/core";
import { snapshot, tempDir, write } from "./init-helpers.js";
import { binPath, cleanEnv, exec, finish, fsTracePath, mockExecutable, startPausedAdopt, underTerminal } from "./process-helpers.js";
import type { Finished } from "./process-helpers.js";

vi.setConfig({ testTimeout: 120_000 });

interface Resource {
  path: string;
  kind: string;
  bytes: Uint8Array;
}

async function distributed(): Promise<Resource[]> {
  const listed = await listMethodologyResources();
  return Promise.all(listed.map(async (r) => ({ path: r.path, kind: r.kind, bytes: await readMethodologyResource(r.path) })));
}

const installedOf = (all: readonly Resource[]): Resource[] => all.filter((r) => r.kind === "governing" || r.kind === "template");
const isRoot = typeof process.getuid === "function" && process.getuid() === 0;

const home = (): string => tempDir("rdd-cli-adopt-home-");
const env = (h: string, extra: Record<string, string> = {}): NodeJS.ProcessEnv => cleanEnv({ HOME: h, USERPROFILE: h, PATH: "/nonexistent-directory", ...extra });

function rdd(args: string[], options: { cwd?: string; home: string; extra?: Record<string, string> }): Promise<Finished> {
  return exec(binPath, args, { cwd: options.cwd, env: env(options.home, options.extra) });
}

/** A recognized project with a customized template and user content. */
async function project(): Promise<string> {
  const root = tempDir("rdd-cli-adopt-");
  const all = await distributed();
  for (const r of installedOf(all)) write(root, r.path, r.bytes);
  const template = all.find((r) => r.kind === "template");
  if (template !== undefined) write(root, template.path, "customized");
  write(root, "notes/todo.md", "keep");
  write(root, "knowledge/ongoing/v0/story.md", "history");
  return root;
}

const normalize = (text: string, root: string): string => text.split(root).join("<root>");
const withoutHeader = (text: string): string => text.split("\n").filter((l) => !l.startsWith("Project root: ")).join("\n");

describe("determinism, output and exit codes (FR-018, NFR-1, AC-016)", () => {
  it("is byte-identical across two runs on identical state, for a report and a refusal", async () => {
    const h = home();
    const root = await project();
    const first = await rdd(["--cwd", root, "adopt"], { home: h });
    expect(await rdd(["--cwd", root, "adopt"], { home: h })).toEqual(first);
    const bare = tempDir();
    write(bare, "README.md", "unrelated");
    const refused = await rdd(["--cwd", bare, "adopt", "--confirm"], { home: h });
    expect(await rdd(["--cwd", bare, "adopt", "--confirm"], { home: h })).toEqual(refused);
  });

  it("gives the same output for every spelling of --cwd", async () => {
    const h = home();
    const root = await project();
    const alias = path.join(tempDir("rdd-cli-adopt-alias-"), "alias");
    symlinkSync(root, alias);
    const reference = await rdd(["--cwd", root, "adopt"], { home: h });
    for (const args of [["--cwd", `${root}/`, "adopt"], ["--cwd", alias, "adopt"], ["--cwd", path.join(root, "notes", ".."), "adopt"]]) {
      expect(await rdd(args, { home: h }), args.join(" ")).toEqual(reference);
    }
    expect(await rdd(["adopt"], { cwd: root, home: h })).toEqual(reference);
    expect(await rdd(["--cwd", ".", "adopt"], { cwd: root, home: h })).toEqual(reference);
  });

  it("is identical between equivalent projects in two directories once the Project root line is excluded", async () => {
    const h = home();
    const [a, b] = [await project(), await project()];
    for (const args of [["adopt"], ["adopt", "--agent", "claude-code"]]) {
      const x = await rdd(["--cwd", a, ...args], { home: h });
      const y = await rdd(["--cwd", b, ...args], { home: h });
      expect(withoutHeader(y.stdout)).toBe(withoutHeader(x.stdout));
      expect(normalize(y.stderr, b)).toBe(normalize(x.stderr, a));
      expect(y.code).toBe(x.code);
    }
  });

  it("is identical with and without a terminal", async () => {
    const h = home();
    const root = await project();
    const piped = await rdd(["--cwd", root, "adopt"], { home: h });
    const terminal = underTerminal([process.execPath, binPath, "--cwd", root, "adopt"]);
    const tty = await exec(terminal.file, terminal.args, { cwd: root, env: env(h), viaNode: false });
    expect(tty.code).toBe(0);
    const echo = "^D\b\b";
    const text = tty.stdout.startsWith(echo) ? tty.stdout.slice(echo.length) : tty.stdout;
    expect(text.replace(/\r\n/g, "\n")).toBe(piped.stdout);
  });

  it("has no ANSI sequence or stack trace, and no absolute path outside the Project root line, in any outcome", async () => {
    const h = home();
    const recognized = await project();
    const unrelated = tempDir();
    write(unrelated, "a.txt", "x");
    const blocked = await project();
    mkdirSync(path.join(blocked, "elsewhere"));
    symlinkSync("elsewhere", path.join(blocked, ".rdd"));
    const invalid = await project();
    write(invalid, ".rdd/manifest.json", "not json");
    const adopted = await project();
    await rdd(["--cwd", adopted, "adopt", "--confirm"], { home: h });
    const runs: Array<[string, string[]]> = [
      [recognized, ["adopt"]],
      [recognized, ["adopt", "--agent", "claude-code"]],
      [unrelated, ["adopt"]],
      [unrelated, ["adopt", "--confirm"]],
      [blocked, ["adopt"]],
      [invalid, ["adopt", "--confirm"]],
      [adopted, ["adopt", "--confirm"]],
      [adopted, ["adopt", "--agent", "claude-code"]],
      [recognized, ["adopt", "extra"]],
    ];
    const outcomes: number[] = [];
    for (const [root, args] of runs) {
      const out = await rdd(["--cwd", root, ...args], { home: h });
      outcomes.push(out.code ?? -1);
      for (const [channel, text] of [["stdout", out.stdout], ["stderr", out.stderr]] as const) {
        expect(text.includes(String.fromCharCode(27)), `${args.join(" ")} ${channel}: ANSI`).toBe(false);
        expect(text, `${args.join(" ")} ${channel}`).not.toMatch(/\bat .*:\d+:\d+\)?$/m);
        const occurrences = text.split(root).length - 1;
        expect(occurrences, `${args.join(" ")} ${channel}`).toBe(channel === "stdout" && text.startsWith("Project root:") ? 1 : 0);
        expect(text.split(root).join(""), `${args.join(" ")} ${channel}`).not.toMatch(/\/(Users|home|private|var|tmp)\//);
      }
    }
    expect(outcomes).toEqual([0, 0, 1, 1, 1, 1, 0, 1, 2]);
  });

  it("uses exit 0 for an eligible report and a confirmed adoption, 1 for a refusal, 2 for a usage error, with each channel as specified", async () => {
    const h = home();
    const root = await project();
    const report = await rdd(["--cwd", root, "adopt"], { home: h });
    expect([report.code, report.stderr]).toEqual([0, ""]);
    const confirmed = await rdd(["--cwd", root, "adopt", "--confirm"], { home: h });
    expect([confirmed.code, confirmed.stderr]).toEqual([0, ""]);
    const bare = tempDir();
    const refused = await rdd(["--cwd", bare, "adopt"], { home: h });
    expect(refused.code).toBe(1);
    expect(refused.stdout.startsWith("Project root:")).toBe(true);
    expect(refused.stderr.startsWith("rdd: error: adoption refused")).toBe(true);
    const usage = await rdd(["--cwd", bare, "adopt", "--nope"], { home: h });
    expect([usage.code, usage.stdout]).toEqual([2, ""]);
  });
});

describe("what adoption touches and what it needs (FR-005, FR-020, NFR-3, AC-012, AC-017, PD-6)", () => {
  async function allowedPaths(): Promise<Set<string>> {
    const all = await distributed();
    const planned = [".rdd", "knowledge", "knowledge/fundamental", "knowledge/ongoing", ".rdd/manifest.json", ...all.map((r) => r.path)];
    const out = new Set<string>([""]);
    for (const p of planned) {
      const parts = p.split("/");
      for (let i = 1; i <= parts.length; i++) out.add(parts.slice(0, i).join("/"));
    }
    return out;
  }

  it("runtime trace: names no .git or .gitignore, nothing inside knowledge/fundamental or knowledge/ongoing, and only inspected paths otherwise", async () => {
    const [h, traceDir] = [home(), tempDir("rdd-cli-adopt-trace-")];
    const root = await project();
    write(root, ".git/HEAD", "ref");
    write(root, ".gitignore", "x");
    write(root, "knowledge/fundamental/doc.md", "keep");
    write(root, "knowledge/fundamental/deep/doc.md", "keep");
    write(root, "CLAUDE.md", "mine");
    write(root, ".claude/skills/mine/SKILL.md", "mine");
    const trace = path.join(traceDir, "trace.jsonl");
    const result = await exec(process.execPath, ["--import", fsTracePath, binPath, "--cwd", root, "adopt", "--confirm", "--agent", "claude-code"], {
      env: env(h, { RDD_FS_TRACE: trace, CANARY_ENV: "CANARY-ENV-VALUE" }),
      viaNode: false,
    });
    expect(result.code).toBe(0);
    const touched = readFileSync(trace, "utf8").trim().split("\n").map((l) => (JSON.parse(l) as { path: string }).path);
    expect(touched.length).toBeGreaterThan(0);
    const inside = touched.filter((p) => p === root || p.startsWith(`${root}/`)).map((p) => path.relative(root, p).split(path.sep).join("/"));
    expect(inside.length).toBeGreaterThan(0);
    const skills = (await distributed()).filter((r) => r.kind === "skill").flatMap((r) => r.path.split("/").map((_, i, parts) => parts.slice(0, i + 1).join("/")));
    const allowed = new Set([...(await allowedPaths()), ...skills, "CLAUDE.md", ".claude", ".claude/skills"]);
    for (const p of inside) {
      if (/^\.rdd\/init-[0-9a-f]{16}\.tmp$/.test(p)) continue;
      expect(allowed.has(p), p).toBe(true);
    }
    expect(inside.filter((p) => p === ".git" || p.startsWith(".git/") || p === ".gitignore")).toEqual([]);
    expect(inside.filter((p) => /^knowledge\/(fundamental|ongoing)\//.test(p))).toEqual([]);
    expect(touched.filter((p) => p.startsWith(h))).toEqual([]);
    expect(`${result.stdout}${result.stderr}`).not.toMatch(/CANARY/);
  });

  it("environment independence: the same result with and without .git, with an empty PATH, with canary environment values and without HOME", async () => {
    const h = home();
    const root = await project();
    const reference = await rdd(["--cwd", root, "adopt", "--agent", "claude-code"], { home: h });
    expect(reference.code).toBe(0);

    const withGit = await project();
    write(withGit, ".git/HEAD", "ref");
    write(withGit, ".gitignore", "x");
    const gitRun = await rdd(["--cwd", withGit, "adopt", "--agent", "claude-code"], { home: h });
    expect(gitRun.code).toBe(0);
    // .git is an ordinary name: nothing about it appears and nothing differs.
    expect(withoutHeader(gitRun.stdout)).toBe(withoutHeader(reference.stdout));

    const variants: Array<Record<string, string>> = [{ PATH: "" }, { CANARY_A: "x", CANARY_B: "y", NODE_ENV: "production", LANG: "C" }];
    for (const extra of variants) {
      expect(await rdd(["--cwd", root, "adopt", "--agent", "claude-code"], { home: h, extra }), JSON.stringify(extra)).toEqual(reference);
    }
    const noHome = cleanEnv({ PATH: "/nonexistent-directory" });
    delete noHome["HOME"];
    delete noHome["USERPROFILE"];
    expect(await exec(binPath, ["--cwd", root, "adopt", "--agent", "claude-code"], { env: noHome })).toEqual(reference);
  });

  it("runtime behavior: a tripwire claude is never executed and an open standard-input pipe is never waited on, in every mode", async () => {
    const h = home();
    const record = path.join(tempDir("rdd-cli-adopt-trip-"), "record");
    const bin = mockExecutable("claude", record, { version: "9.9.9 (Claude Code)" });
    const root = await project();
    for (const args of [["adopt"], ["adopt", "--agent", "claude-code"], ["adopt", "--confirm", "--agent", "claude-code"], ["adopt", "--confirm"]]) {
      const child = spawn(process.execPath, [binPath, "--cwd", root, ...args], { env: env(h, { PATH: bin }), stdio: ["pipe", "pipe", "pipe"] });
      const result = await finish(child);
      child.stdin?.destroy();
      expect([0, 1], args.join(" ")).toContain(result.code);
    }
    expect(existsSync(record)).toBe(false);
    expect(existsSync(path.join(root, ".rdd", "manifest.json"))).toBe(true);
  });

  it("changes nothing outside the project: a sentinel beside it and the home directory are unchanged", async () => {
    const [h, sentinelParent] = [home(), tempDir("rdd-cli-adopt-sentinel-")];
    write(h, ".claude/.credentials.json", '{"canary":"CANARY-CREDENTIAL-VALUE"}\n');
    write(sentinelParent, "sentinel/keep.txt", "keep");
    const [homeBefore, sentinelBefore] = [snapshot(h), snapshot(sentinelParent)];
    const root = await project();
    await rdd(["--cwd", root, "adopt", "--confirm", "--agent", "claude-code"], { home: h });
    expect(snapshot(h)).toEqual(homeBefore);
    expect(snapshot(sentinelParent)).toEqual(sentinelBefore);
  });
});

describe("interruption by SIGINT and SIGTERM at each pause point (AC-013, FR-013, FR-019)", () => {
  async function reference(h: string): Promise<Buffer> {
    const root = await project();
    await rdd(["--cwd", root, "adopt", "--confirm"], { home: h });
    return readFileSync(path.join(root, ".rdd", "manifest.json"));
  }

  const tmpFiles = (root: string): string[] => (existsSync(path.join(root, ".rdd")) ? readdirSync(path.join(root, ".rdd")).filter((n) => n.endsWith(".tmp")) : []);
  const CLOSING = 'No manifest was written by this run. Run "rdd adopt --confirm" again after resolving the cause.\n';

  for (const signal of ["SIGINT", "SIGTERM"] as const) {
    for (const [label, point] of [["after .rdd/ was created", "dir:1"], ["the manifest's temporary file written but not linked", "temp:1"]] as const) {
      it(`${signal} ${label}: the interruption outcome, no manifest, no temporary file, and a rerun converges`, async () => {
        const [h, scratch, root] = [home(), tempDir("rdd-cli-adopt-handshake-"), await project()];
        const expected = await reference(h);
        const paused = startPausedAdopt(root, point, path.join(scratch, "reached"), h, ["--confirm"]);
        await paused.reached;
        paused.child.kill(signal);
        const result = await finish(paused.child);
        if (signal === "SIGINT") expect(result).toMatchObject({ code: 130, signal: null });
        else expect(result).toMatchObject({ code: null, signal: "SIGTERM" });
        expect(result.stdout).toBe("");
        expect(result.stderr).toBe(`rdd: error: adoption was interrupted\nCreated before the interruption:\n  .rdd/\n${CLOSING}`);
        expect(existsSync(path.join(root, ".rdd", "manifest.json"))).toBe(false);
        expect(tmpFiles(root)).toEqual([]);

        const rerun = await rdd(["--cwd", root, "adopt", "--confirm"], { home: h });
        expect(rerun.code).toBe(0);
        expect(readFileSync(path.join(root, ".rdd", "manifest.json")).equals(expected)).toBe(true);
      });
    }

    it(`${signal} after the manifest was linked (the commit point passed): success, exit 0, a valid manifest, and a rerun is already initialized`, async () => {
      const [h, scratch, root] = [home(), tempDir("rdd-cli-adopt-handshake-"), await project()];
      const expected = await reference(h);
      const paused = startPausedAdopt(root, "after-manifest-link", path.join(scratch, "reached"), h, ["--confirm"]);
      await paused.reached;
      paused.child.kill(signal);
      const result = await finish(paused.child);
      expect(result).toMatchObject({ code: 0, signal: null });
      expect(result.stderr).toBe("");
      expect(result.stdout).toMatch(/^Adopted: /m);
      expect(readFileSync(path.join(root, ".rdd", "manifest.json")).equals(expected)).toBe(true);
      expect(tmpFiles(root)).toEqual([]);
      const again = await rdd(["--cwd", root, "adopt", "--confirm"], { home: h });
      expect(again.stdout).toContain("Nothing was changed: rdd adopt does not update or verify an initialized project.");
    });
  }

  it.skipIf(isRoot)("a read-only project: the report works and changes nothing, the confirmed run fails with the reason and no .rdd", async () => {
    const [h, root] = [home(), await project()];
    chmodSync(root, 0o555);
    try {
      const before = snapshot(root);
      const report = await rdd(["--cwd", root, "adopt"], { home: h });
      expect(report.code).toBe(0);
      const failed = await rdd(["--cwd", root, "adopt", "--confirm"], { home: h });
      expect(failed.code).toBe(1);
      expect(failed.stderr).toMatch(/^rdd: error: cannot create "\.rdd": (permission denied \(EACCES\)|read-only file system \(EROFS\))\nNothing was created\.\n/);
      expect(failed.stderr.endsWith(CLOSING)).toBe(true);
      expect(snapshot(root)).toEqual(before);
      expect(existsSync(path.join(root, ".rdd"))).toBe(false);
    } finally {
      chmodSync(root, 0o755);
    }
  });
});

describe("two processes at the same time (AC-014, NFR-4)", () => {
  it("30 overlapping pairs of adoption with adoption and with rdd init: nothing partial or overwritten, at most one manifest creation, and a rerun converges", async () => {
    const h = home();
    const all = await distributed();
    const installed = installedOf(all);
    for (let i = 0; i < 30; i++) {
      const root = tempDir("rdd-cli-adopt-pair-");
      for (const r of installed) write(root, r.path, r.bytes);
      const second = i % 2 === 0 ? ["adopt", "--confirm"] : ["init"];
      const [a, b] = await Promise.all([rdd(["--cwd", root, "adopt", "--confirm"], { home: h }), rdd(["--cwd", root, ...second], { home: h })]);
      for (const out of [a, b]) {
        expect([0, 1], `${out.stderr}`).toContain(out.code);
        expect(out.stderr).not.toMatch(/\bat .*:\d+:\d+\)?$|unexpected internal error/m);
      }
      const creators = [a, b].filter((r) => r.code === 0 && /^Created:\n(?: {2}.*\n)* {2}\.rdd\/manifest\.json\n/m.test(r.stdout));
      expect(creators.length, `${a.stdout}|${b.stdout}`).toBeLessThanOrEqual(1);
      expect(readdirSync(root).filter((n) => n.endsWith(".tmp"))).toEqual([]);
      if (existsSync(path.join(root, ".rdd"))) expect(readdirSync(path.join(root, ".rdd")).filter((n) => n.endsWith(".tmp"))).toEqual([]);
      for (const r of installed) {
        const file = path.join(root, ...r.path.split("/"));
        expect(lstatSync(file).isFile(), r.path).toBe(true);
        expect(Buffer.from(readFileSync(file)).equals(Buffer.from(r.bytes)), r.path).toBe(true);
      }
      const rerun = await rdd(["--cwd", root, "adopt", "--confirm"], { home: h });
      expect(rerun.code, rerun.stderr).toBe(0);
      expect(() => JSON.parse(readFileSync(path.join(root, ".rdd", "manifest.json"), "utf8"))).not.toThrow();
    }
  });
});
