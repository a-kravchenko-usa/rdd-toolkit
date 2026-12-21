import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import process from "node:process";
import { afterEach, describe, expect, it, vi } from "vitest";
import { verdictOf, type Content } from "../src/server/workingTree/eligibility.js";
import { TreeConnection, parseTreeRequest } from "../src/server/workingTree/connection.js";
import { Git, configuredOf, globalArguments, gitEnvironment, locateGit } from "../src/server/workingTree/git.js";
import { WorkingTree } from "../src/server/workingTree/service.js";
import { parseStatus, type StatusEntry } from "../src/server/workingTree/status.js";

// Story v2/011, slice 8 (VC-19; FR-022, FR-023, FR-029, AC-034, AC-035, EC-14, PD-16): what Studio asks Git, what it refuses and how it reads the answers, with a fake `git` that records
// every invocation. The behaviour against the real Git is `working-tree-real.test.ts`.

vi.setConfig({ testTimeout: 30_000 });
const made: string[] = [];
afterEach(() => {
  for (const directory of made.splice(0)) rmSync(directory, { recursive: true, force: true });
});

/** A fake `git` that logs its arguments and environment, and answers by its command from `answers` (a shell snippet each). */
function fake(answers: Record<string, string> = {}) {
  const work = realpathSync(mkdtempSync(path.join(os.tmpdir(), "rdd-fake-git-")));
  made.push(work);
  const root = path.join(work, "project");
  const bin = path.join(work, "bin");
  mkdirSync(root);
  mkdirSync(bin);
  const log = path.join(work, "runs");
  const cases = Object.entries({ "rev-parse": `echo '${root}'`, config: "exit 1", status: "true", ...answers }).map(([command, body]) => `  ${command}) ${body} ;;`).join("\n");
  const program = path.join(bin, "git");
  writeFileSync(program, `#!/bin/sh\nprintf '%s\\n' "$@" >> '${log}'\nenv | grep '^GIT_' | sort | tr '\\n' ' ' >> '${log}'\nprintf '\\n=run-end=\\n' >> '${log}'\ncommand=\nskip=\nfor a in "$@"; do\n  if [ -n "$skip" ]; then skip=; continue; fi\n  case "$a" in -c) skip=1 ;; -*) ;; *) command="$a"; break ;; esac\ndone\ncase "$command" in\n${cases}\n  *) exit 3 ;;\nesac\n`);
  chmodSync(program, 0o755);
  const git = (over: { timeoutMs?: number; outputBytes?: number } = {}): Git => new Git(root, { environment: () => ({ PATH: `${bin}${path.delimiter}/bin:/usr/bin`, HOME: work, GIT_DIR: "/elsewhere", GIT_EXTERNAL_DIFF: "evil" }), ...over });
  return {
    root,
    bin,
    program,
    tree: (over?: { timeoutMs?: number; outputBytes?: number }) => new WorkingTree({ root, git: git(over), reader: () => undefined }),
    runs: (): string[][] => (existsSync(log) ? readFileSync(log, "utf8").split("\n=run-end=\n").filter(Boolean).map((run) => run.split("\n")) : []),
  };
}

describe("what Studio asks Git", () => {
  it("puts the fixed options before the command, pathspecs literal, and passes no inherited GIT_ variable", async () => {
    const f = fake();
    expect((await f.tree().read(true)).state).toEqual({ kind: "clean" });
    const runs = f.runs();
    expect(runs).toHaveLength(3);
    for (const run of runs) {
      expect(run.slice(0, 7)).toEqual(["--literal-pathspecs", "-c", "core.fsmonitor=false", "-c", "core.hooksPath=/dev/null", "-c", "core.quotepath=false"]);
      expect(run.at(-1)).toBe("GIT_OPTIONAL_LOCKS=0 GIT_TERMINAL_PROMPT=0 ");
    }
    expect(runs.map((run) => run[7])).toEqual(["rev-parse", "config", "status"]);
    expect(runs[2]!.slice(7, -1)).toEqual(["status", "--porcelain=v2", "-z", "--untracked-files=all", "--no-renames", "--ignore-submodules=all", "--", "."]);
    expect(gitEnvironment({ PATH: "x", GIT_DIR: "d", GIT_ASKPASS: "a" })).toEqual({ PATH: "x", GIT_TERMINAL_PROMPT: "0", GIT_OPTIONAL_LOCKS: "0", LC_ALL: "C" });
  });

  it("reads the configured names, and nothing when one cannot be switched off", () => {
    expect(configuredOf("filter.b.clean\0filter.a.smudge\0filter.a.clean\0hook.pre.command\0core.autocrlf\0")).toEqual({ filters: ["a", "b"], hooks: ["pre"] });
    expect(configuredOf("")).toEqual({ filters: [], hooks: [] });
    expect(configuredOf("filter.x=y.clean\0")).toBeUndefined();
  });

  it("switches off every configured filter and hook by name", async () => {
    const f = fake({ config: "printf 'filter.lfs.clean\\0filter.lfs.smudge\\0filter.a.b.process\\0hook.pre.command\\0'" });
    await f.tree().read(false);
    const status = f.runs()[2]!;
    for (const setting of ["filter.lfs.clean=", "filter.lfs.smudge=", "filter.lfs.process=", "filter.lfs.required=false", "filter.a.b.clean=", "hook.pre.enabled=false"]) expect(status).toContain(setting);
    expect(globalArguments({ filters: ["x"], hooks: [] }).join(" ")).toContain("-c filter.x.clean= -c filter.x.smudge= -c filter.x.process= -c filter.x.required=false");
  });

  it.each([
    ["a filter name holding `=`", "printf 'filter.a=b.clean\\0'"],
    ["a name with a control character", "printf 'filter.a\\tb.clean\\0'"],
    ["more than 64 names", `printf '${Array.from({ length: 65 }, (_, i) => `filter.f${i}.clean\\0`).join("")}'`],
    ["a partial clone", "printf 'extensions.partialclone\\0'"],
    ["a promisor remote", "printf 'remote.origin.promisor\\0'"],
  ])("refuses the repository for %s, running nothing after the names", async (_, config) => {
    const f = fake({ config });
    expect((await f.tree().read(true)).state).toEqual({ kind: "unknown", reason: "refused" });
    expect(f.runs().map((run) => run[7])).toEqual(["rev-parse", "config"]);
  });

  it("fails closed: a run that fails, is refused by Git, ends late or says too much leaves the state unknown", async () => {
    const state = async (answers: Record<string, string>, over?: { timeoutMs?: number; outputBytes?: number }) => (await fake(answers).tree(over).read(true)).state;
    expect(await state({ "rev-parse": "echo 'fatal: not a git repository' >&2; exit 128" })).toEqual({ kind: "unknown", reason: "not-a-repository" });
    expect(await state({ "rev-parse": "echo 'fatal: detected dubious ownership' >&2; exit 128" })).toEqual({ kind: "unknown", reason: "refused" });
    expect(await state({ "rev-parse": "echo /somewhere/else" })).toEqual({ kind: "unknown", reason: "refused" });
    expect(await state({ config: "exit 2" })).toEqual({ kind: "unknown", reason: "failed" });
    expect(await state({ status: "exit 1" })).toEqual({ kind: "unknown", reason: "failed" });
    expect(await state({ status: "printf 'z unknown\\0'" })).toEqual({ kind: "unknown", reason: "failed" });
    expect(await state({ status: "sleep 5" }, { timeoutMs: 200 })).toEqual({ kind: "unknown", reason: "timeout" });
    expect(await state({ status: "head -c 100000 /dev/zero" }, { outputBytes: 1000 })).toEqual({ kind: "unknown", reason: "failed" });
  });

  it("refuses a Git inside the project without running it, and knows the system stub without its tools as no Git", () => {
    const f = fake();
    const inside = path.join(f.root, "node_modules", ".bin");
    mkdirSync(inside, { recursive: true });
    writeFileSync(path.join(inside, "git"), "#!/bin/sh\n", { mode: 0o755 });
    expect(locateGit(f.root, `${inside}${path.delimiter}${f.bin}`)).toEqual({ ok: false, reason: "refused" });
    expect(locateGit(f.root, "node_modules/.bin")).toEqual({ ok: false, reason: "refused" });
    expect(locateGit(f.root, f.bin)).toEqual({ ok: true, program: f.program });
    expect(locateGit(f.root, "")).toEqual({ ok: false, reason: "no-git" });
    if (process.platform === "darwin") {
      expect(locateGit(f.root, "/usr/bin", () => false)).toEqual({ ok: false, reason: "no-git" });
      expect(locateGit(f.root, "/usr/bin", () => true).ok).toBe(true);
    }
  });

  it.skipIf(!existsSync("/usr/bin/git"))("treats /usr/bin/git as the system stub only on macOS: on Linux it is Git itself, whatever developer tools exist (Story v2.2/004, FR-012)", () => {
    const f = fake();
    expect(locateGit(f.root, "/usr/bin", () => false, "linux").ok).toBe(true);
    expect(locateGit(f.root, "/usr/bin", () => false, "darwin")).toEqual({ ok: false, reason: "no-git" });
    expect(locateGit(f.root, "/usr/bin", () => true, "darwin").ok).toBe(true);
    expect(locateGit(f.root, "", () => true, "linux")).toEqual({ ok: false, reason: "no-git" });
  });

  it("lists at most 2,000 files and counts them all, and drops protected names from both", async () => {
    const paths = [...Array.from({ length: 2_005 }, (_, i) => `f${i}.txt`), ".env", "a/.ssh/k"];
    const f = fake({ status: `printf '${paths.map((file) => `? ${file}\\0`).join("")}'` });
    const reading = await f.tree().read(false);
    expect(reading.state.kind === "changes" && [reading.state.total, reading.state.files.length]).toEqual([2_005, 2_000]);
  });
});

const entry = (record: string): StatusEntry => parseStatus(`${record}\0`)[0]!;
const H = "a".repeat(40);
const tracked = (xy: string, path_ = "f.md", mode = "100644", index = mode, indexObject = H): StatusEntry => entry(`1 ${xy} N... ${mode} ${index} ${mode} ${H} ${indexObject} ${path_}`);
const read: Content = { status: "read", sha256: "0".repeat(64) };

describe("reading the status records", () => {
  it("reads names with spaces, newlines, quotes, non-ASCII letters and leading dashes, each kind, and what is staged", () => {
    const names = ["a b.md", "line\nbreak.md", 'quo"te.md', "é.md", "-dash.md"];
    expect(parseStatus(names.map((name) => `? ${name}\0`).join("")).map((item) => item.path)).toEqual(names);
    expect([tracked(".M").change, tracked(".D").change, tracked("A.").change, tracked("T.").change]).toEqual(["changed", "deleted", "added", "changed"]);
    expect([tracked(".M").staged, tracked("M.").staged, tracked("MM").staged, tracked(".A").staged]).toEqual([false, true, true, true]);
    expect(tracked(".M", "with space/x y.md").path).toBe("with space/x y.md");
    expect(entry(`u UU N... 100644 100644 100644 100644 ${H} ${H} ${H} c.md`)).toMatchObject({ path: "c.md", conflicted: true, staged: false });
    expect(() => parseStatus("2 R. N... 100644 100644 100644 a b R100 new\0old\0")).toThrow();
  });
});

describe("which files a discard may touch", () => {
  it.each([
    ["an untracked file", entry("? n.md"), false, read, "delete"],
    ["an unstaged change", tracked(".M"), false, read, "restore"],
    ["an unstaged deletion", tracked(".D"), false, { status: "absent" } as Content, "restore"],
    ["a staged change", tracked("M."), false, read, { keep: "staged" }],
    ["staged and changed again", tracked("MM"), false, read, { keep: "staged" }],
    ["intended to be added", tracked(".A"), false, read, { keep: "staged" }],
    ["an index that differs from HEAD", tracked(".M", "f.md", "100644", "100644", "b".repeat(40)), false, read, { keep: "staged" }],
    ["a conflict", entry(`u UU N... 100644 100644 100644 100644 ${H} ${H} ${H} c.md`), false, read, { keep: "conflicted" }],
    ["a filtered file", tracked(".M"), true, read, { keep: "filtered" }],
    ["a tracked link", tracked(".M", "l", "120000"), false, { status: "symbolic" } as Content, { keep: "link" }],
    ["a submodule", tracked(".M", "m", "160000"), false, { status: "not-regular" } as Content, { keep: "not-regular" }],
    ["an untracked link", entry("? l"), false, { status: "symbolic" } as Content, { keep: "link" }],
    ["a file too large to verify", tracked(".M"), false, { status: "too-large" } as Content, { keep: "too-large" }],
    ["a change that became a link", tracked(".T"), false, { status: "symbolic" } as Content, { keep: "link" }],
    ["a deletion with something there", tracked(".D"), false, read, { keep: "unreadable" }],
  ] as const)("%s", (_, item, filtered, content, expected) => {
    expect(verdictOf(item, filtered, content)).toEqual(expected);
  });
});

describe("the page's messages", () => {
  const id = "a".repeat(32);
  it("takes exactly the three shapes, and nothing else", () => {
    expect(parseTreeRequest('{"type":"tree-read","seq":1,"window":true}')).toEqual({ type: "tree-read", seq: 1, window: true });
    expect(parseTreeRequest(`{"type":"tree-diff","seq":2,"snapshot":"${id}","path":"a/b.md"}`)).toBeDefined();
    expect(parseTreeRequest(`{"type":"tree-discard","snapshot":"${id}","paths":["a.md"]}`)).toBeDefined();
    for (const bad of [
      '{"type":"tree-read","seq":0,"window":true}', '{"type":"tree-read","seq":1}', '{"type":"tree-read","seq":1,"window":true,"cwd":"/"}', '{"type":"tree-run","seq":1}', "not json",
      `{"type":"tree-diff","seq":1,"snapshot":"x","path":"a"}`, `{"type":"tree-diff","seq":1,"snapshot":"${id}","path":"../a"}`, `{"type":"tree-diff","seq":1,"snapshot":"${id}","path":"/a"}`,
      `{"type":"tree-discard","snapshot":"${id}","paths":"a"}`, `{"type":"tree-discard","snapshot":"${id}","paths":[1]}`,
    ]) expect(parseTreeRequest(bad), bad).toBeUndefined();
  });

  it("refuses a discard against anything but this page's latest reading, and answers in order while Git hangs, holding up no one else", async () => {
    const f = fake({ status: "sleep 1" });
    const sent: Array<Record<string, unknown>> = [];
    const refusals: number[] = [];
    const connection = new TreeConnection(f.tree(), { send: (text) => sent.push(JSON.parse(text) as Record<string, unknown>), refuse: () => refusals.push(1) });
    const started = performance.now();
    connection.receiveText(`{"type":"tree-discard","snapshot":"${id}","paths":[]}`);
    connection.receiveText('{"type":"tree-read","seq":1,"window":false}');
    expect(performance.now() - started).toBeLessThan(200);
    await vi.waitFor(() => expect(sent.filter((message) => message["type"] === "tree-state")).toHaveLength(2), { timeout: 10_000 });
    expect(sent[0]).toMatchObject({ type: "tree-discard-result", outcome: "refused", reason: "not-latest" });
    connection.receiveText('{"type":"tree-nonsense"}');
    expect(refusals).toHaveLength(1);
  });
});

describe("the instance's end (no child process remains)", () => {
  const alive = (pid: number): boolean => {
    try {
      process.kill(pid, 0);
      return true;
    } catch {
      return false;
    }
  };
  const until = async (done: () => boolean): Promise<void> => {
    for (let tries = 0; tries < 400 && !done(); tries += 1) await new Promise((resolve) => setTimeout(resolve, 10));
  };

  it("ends a Git that is still running after the grace, so that the reading answers and no process is left, and starts none afterwards", async () => {
    // the fake says which process it is, then stays
    const f = fake({ status: 'echo $$ > "$0.pid"; exec sleep 30' });
    const pidFile = `${f.program}.pid`;
    const tree = f.tree();
    const reading = tree.read(false);
    await until(() => existsSync(pidFile) && readFileSync(pidFile, "utf8").endsWith("\n"));
    const pid = Number(readFileSync(pidFile, "utf8"));
    expect(alive(pid)).toBe(true);
    const started = Date.now();
    await tree.dispose(50);
    expect(Date.now() - started).toBeLessThan(5_000);
    await expect(reading).resolves.toMatchObject({ state: { kind: "unknown" } });
    expect(alive(pid)).toBe(false);
    const runs = f.runs().length;
    await expect(tree.read(false)).resolves.toMatchObject({ state: { kind: "unknown" } });
    expect(f.runs().length, "no run after the end").toBe(runs);
  });

  it("ends at once when nothing runs, and lets a run that is about to finish do so", async () => {
    const f = fake();
    const idle = f.tree();
    await idle.dispose(5_000);
    const tree = f.tree();
    const reading = tree.read(false);
    await tree.dispose(5_000);
    await expect(reading).resolves.toMatchObject({ state: { kind: "clean" } });
  });
});

