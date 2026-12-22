import { execFileSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, renameSync, rmSync, statSync, symlinkSync, utimesSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import process from "node:process";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createDocuments } from "../src/server/documents/index.js";
import type { Documents } from "../src/server/documents/index.js";
import { Git } from "../src/server/workingTree/git.js";
import { WorkingTree } from "../src/server/workingTree/service.js";
import type { Reading, Snapshot } from "../src/server/workingTree/service.js";
import type { TreeFile } from "../src/shared/workingTree.js";

// Story v2/011, slice 8 (VC-20; FR-022, FR-023, FR-029, BR-4, AC-021, AC-022, AC-033, AC-034, AC-035, EC-13 to EC-16, EC-18, EC-19, PD-16): Working Tree Review against the REAL `git`
// of this machine, on throwaway repositories under the test's own temporary directory, with a home and a Git configuration of their own. The suite is skipped, never passed, where
// no `git` is installed.

vi.setConfig({ testTimeout: 60_000 });

const gitProgram = (process.env["PATH"] ?? "").split(path.delimiter).map((entry) => path.join(entry, "git")).find((file) => existsSync(file));

const made: string[] = [];
const opened: Documents[] = [];
afterEach(async () => {
  for (const documents of opened.splice(0)) await documents.dispose();
  for (const directory of made.splice(0)) rmSync(directory, { recursive: true, force: true });
});

interface Repo {
  readonly root: string;
  readonly home: string;
  readonly marks: string;
  git(...args: string[]): string;
  write(file: string, content: string | Buffer): void;
  read(file: string): string;
  tree(): WorkingTree;
  /** What Git wrote in `.git` that no operation of Studio may change: references, HEAD, configuration, stash, hooks and logs. */
  metadata(): string;
  /** The index's entries: what is staged. */
  index(): string;
}

function repository(options: { commit?: boolean; files?: Record<string, string>; project?: string; init?: boolean } = {}): Repo {
  const work = realpathSync(mkdtempSync(path.join(os.tmpdir(), "rdd-tree-")));
  made.push(work);
  const top = path.join(work, "repo");
  const root = options.project === undefined ? top : path.join(top, options.project);
  const home = path.join(work, "home");
  const marks = path.join(work, "marks");
  for (const directory of [root, home, marks]) mkdirSync(directory, { recursive: true });
  const environment = { PATH: process.env["PATH"] ?? "", HOME: home, XDG_CONFIG_HOME: home };
  // `git commit` starts a detached maintenance run. It may still be working in `.git` when the folder is removed (suspected in Issue Q-049, not reproduced), so it is switched off.
  const git = (...args: string[]): string =>
    execFileSync(gitProgram!, ["-c", "maintenance.auto=false", "-c", "gc.auto=0", ...args], { cwd: top, encoding: "utf8", env: { ...environment, GIT_CONFIG_NOSYSTEM: "1", GIT_AUTHOR_NAME: "t", GIT_AUTHOR_EMAIL: "t@example.invalid", GIT_COMMITTER_NAME: "t", GIT_COMMITTER_EMAIL: "t@example.invalid" }, stdio: ["ignore", "pipe", "pipe"] });
  const write = (file: string, content: string | Buffer): void => {
    const target = path.join(root, ...file.split("/"));
    mkdirSync(path.dirname(target), { recursive: true });
    writeFileSync(target, content);
  };
  if (options.init !== false) git("init", "-q", "-b", "main");
  for (const [file, content] of Object.entries(options.files ?? { "a.md": "alpha\n", "b.md": "beta\n", "c.md": "gamma\n" })) write(file, content);
  if (options.init !== false && options.commit !== false) {
    git("add", "-A");
    git("commit", "-q", "-m", "one");
  }
  const walk = (directory: string, prefix: string): string[] =>
    readdirSync(directory, { withFileTypes: true }).flatMap((entry) => (entry.isDirectory() ? walk(path.join(directory, entry.name), `${prefix}${entry.name}/`) : [`${prefix}${entry.name} ${readFileSync(path.join(directory, entry.name)).toString("base64")}`]));
  return {
    root,
    home,
    marks,
    git,
    write,
    read: (file) => readFileSync(path.join(root, ...file.split("/")), "utf8"),
    tree() {
      const documents = createDocuments({ root, onFault: () => undefined });
      opened.push(documents);
      return new WorkingTree({ root, git: new Git(root, { environment: () => environment }), reader: () => documents.reader() });
    },
    metadata: () => ["HEAD", "config", "refs", "logs", "hooks", "packed-refs"].flatMap((name) => {
      const target = path.join(top, ".git", name);
      return !existsSync(target) ? [] : statSync(target).isDirectory() ? walk(target, `${name}/`) : [`${name} ${readFileSync(target).toString("base64")}`];
    }).sort().join("\n"),
    index: () => git("ls-files", "--stage"),
  };
}

const files = (reading: Reading): readonly TreeFile[] => (reading.state.kind === "changes" ? reading.state.files : []);
const listed = (reading: Reading): Record<string, unknown> => Object.fromEntries(files(reading).map((file) => [file.path, [file.change, file.discard]]));
const named = (reading: Reading): string[] => files(reading).filter((file) => file.discard === "restore" || file.discard === "delete").map((file) => file.path);
const snapshotOf = (reading: Reading): Snapshot => reading.snapshot!;

describe.skipIf(gitProgram === undefined)("reading the working tree with the real Git", () => {
  it("is clean with nothing changed, and lists changed, added and deleted files with what Discard Changes would do with each", async () => {
    const r = repository();
    const tree = r.tree();
    expect((await tree.read(true)).state).toEqual({ kind: "clean" });
    r.write("a.md", "alpha\nmore\n");
    rmSync(path.join(r.root, "b.md"));
    r.write("notes/new one.txt", "new\n");
    r.write("-dash.md", "d\n");
    const reading = await tree.read(true);
    expect(listed(reading)).toEqual({ "a.md": ["changed", "restore"], "b.md": ["deleted", "restore"], "notes/new one.txt": ["added", "delete"], "-dash.md": ["added", "delete"] });
    expect(reading.state.kind === "changes" && reading.state.total).toBe(4);
    // the tree's own reading reads no content and decides nothing
    const quick = await tree.read(false);
    expect(quick.snapshot).toBeUndefined();
    expect(files(quick).every((file) => file.discard === undefined)).toBe(true);
  });

  it("shows each file's difference, and says in words what it cannot show", async () => {
    const r = repository({ files: { "a.md": "alpha\n", "b.md": "beta\n", "logo.bin": "x\u0000y", "big.md": "line\n" } });
    r.write("a.md", "alpha\nmore\n");
    rmSync(path.join(r.root, "b.md"));
    r.write("logo.bin", "x\u0000z");
    r.write("big.md", "another line\n".repeat(6_000));
    r.write("new.txt", "one\ntwo\n");
    r.write("huge.txt", "y".repeat(2 * 1024 * 1024));
    r.write("image.dat", Buffer.from([1, 0, 2]));
    const tree = r.tree();
    const snapshot = snapshotOf(await tree.read(true));
    const diff = (file: string) => tree.difference(snapshot, file);
    const a = await diff("a.md");
    expect(a.kind === "lines" && a.lines.filter((line) => line.startsWith("+more"))).toHaveLength(1);
    const b = await diff("b.md");
    expect(b.kind === "lines" && b.lines).toContain("-beta");
    expect(await diff("new.txt")).toEqual({ kind: "lines", lines: ["+one", "+two"] });
    expect(await diff("logo.bin")).toEqual({ kind: "binary" });
    expect(await diff("image.dat")).toEqual({ kind: "binary" });
    expect(await diff("big.md")).toEqual({ kind: "too-large" });
    expect(await diff("huge.txt")).toEqual({ kind: "too-large" });
    rmSync(path.join(r.root, "new.txt"));
    expect(await diff("new.txt")).toEqual({ kind: "gone" });
    expect(await diff("not-listed.md")).toEqual({ kind: "failed" });
  });

  it("lists only the project's paths when the project is a folder of a larger repository", async () => {
    const r = repository({ project: "app", files: { "in.md": "in\n" } });
    writeFileSync(path.join(r.root, "..", "outside.md"), "outside\n");
    r.write("in.md", "in\nchanged\n");
    const reading = await r.tree().read(true);
    expect(listed(reading)).toEqual({ "in.md": ["changed", "restore"] });
    await r.tree().read(false);
  });

  it("reads a repository with no commit, where everything is added, and says when there is no repository or no Git", async () => {
    const r = repository({ commit: false });
    r.git("add", "a.md");
    r.write("a.md", "alpha\nagain\n");
    const tree = r.tree();
    const reading = await tree.read(true);
    expect(listed(reading)).toEqual({ "a.md": ["added", { keep: "staged" }], "b.md": ["added", "delete"], "c.md": ["added", "delete"] });
    expect((await tree.difference(snapshotOf(reading), "a.md")).kind).toBe("lines");

    const plain = repository({ init: false });
    expect((await plain.tree().read(true)).state).toEqual({ kind: "unknown", reason: "not-a-repository" });

    const documents = createDocuments({ root: plain.root, onFault: () => undefined });
    opened.push(documents);
    const none = new WorkingTree({ root: plain.root, git: new Git(plain.root, { environment: () => ({ PATH: plain.marks, HOME: plain.home }) }), reader: () => documents.reader() });
    expect((await none.read(true)).state).toEqual({ kind: "unknown", reason: "no-git" });
  });

  it("leaves protected names out of the list and the count", async () => {
    const r = repository();
    r.write("knowledge/.env", "SECRET=1\n");
    r.write(".ssh/id", "k\n");
    r.write("ok.md", "ok\n");
    const reading = await r.tree().read(true);
    expect(listed(reading)).toEqual({ "ok.md": ["added", "delete"] });
    expect(reading.state.kind === "changes" && reading.state.total).toBe(1);
  });
});

describe.skipIf(gitProgram === undefined)("no program other than Git runs (AC-034, PD-16)", () => {
  it("neutralizes every configured filter, hook, monitor and difference driver for its own runs, in reading, difference and discard", async () => {
    const r = repository({ files: { "a.txt": "one\n", "f.dat": "data\n", "g.dat": "data\n", "x.pdf": "doc\n", "t.conv": "text\n" } });
    const mark = (name: string): string => {
      const file = path.join(r.marks, `${name}.sh`);
      writeFileSync(file, `#!/bin/sh\necho ${name} >> '${path.join(r.marks, "ran")}'\ncat 2>/dev/null\nexit 0\n`);
      chmodSync(file, 0o755);
      return file;
    };
    r.write(".gitattributes", "f.dat filter=mark\ng.dat filter=proc\nx.pdf diff=ext\nt.conv diff=conv\n");
    r.git("add", "-A");
    r.git("commit", "-q", "-m", "attributes");
    for (const [key, value] of [
      ["filter.mark.clean", mark("clean")], ["filter.mark.smudge", mark("smudge")], ["filter.mark.required", "true"], ["filter.proc.process", mark("process")], ["filter.proc.required", "true"],
      ["hook.cfg.command", mark("config-hook")], ["hook.cfg.event", "post-checkout"], ["core.fsmonitor", mark("fsmonitor")],
      ["diff.external", mark("external")], ["diff.ext.command", mark("ext-command")], ["diff.conv.textconv", mark("textconv")],
    ] as const) r.git("config", key, value);
    for (const hook of ["post-checkout", "post-index-change"]) {
      const file = path.join(r.root, ".git", "hooks", hook);
      writeFileSync(file, `#!/bin/sh\necho ${hook} >> '${path.join(r.marks, "ran")}'\n`);
      chmodSync(file, 0o755);
    }
    for (const file of ["a.txt", "f.dat", "g.dat", "x.pdf", "t.conv"]) r.write(file, "changed\n");
    const before = r.metadata();
    const tree = r.tree();
    const reading = await tree.read(true);
    expect(listed(reading)).toEqual({ "a.txt": ["changed", "restore"], "f.dat": ["changed", { keep: "filtered" }], "g.dat": ["changed", { keep: "filtered" }], "x.pdf": ["changed", "restore"], "t.conv": ["changed", "restore"] });
    for (const file of named(reading)) expect((await tree.difference(snapshotOf(reading), file)).kind, file).toBe("lines");
    expect(await tree.difference(snapshotOf(reading), "f.dat")).toEqual({ kind: "filtered" });
    expect(await tree.discard(snapshotOf(reading), named(reading))).toEqual({ outcome: "discarded", restored: 3, deleted: 0 });
    expect(existsSync(path.join(r.marks, "ran")) ? readFileSync(path.join(r.marks, "ran"), "utf8") : "").toBe("");
    expect([r.read("a.txt"), r.read("f.dat"), r.read("g.dat")]).toEqual(["one\n", "changed\n", "changed\n"]);
    // the user's configuration is as it was
    expect(r.metadata()).toBe(before);
  });

  it("does not look into a submodule, and never runs a `git` that lies inside the project", async () => {
    const r = repository();
    const sub = repository({ files: { "s.txt": "s\n" } });
    r.git("-c", "protocol.file.allow=always", "submodule", "add", "-q", sub.root, "mod");
    r.git("commit", "-q", "-m", "submodule");
    r.write("mod/untracked.txt", "u\n");
    r.write("mod/s.txt", "changed\n");
    expect((await r.tree().read(true)).state).toEqual({ kind: "clean" });

    const inside = path.join(r.root, "node_modules", ".bin");
    mkdirSync(inside, { recursive: true });
    const fake = path.join(inside, "git");
    writeFileSync(fake, `#!/bin/sh\necho inside >> '${path.join(r.marks, "ran")}'\n`);
    chmodSync(fake, 0o755);
    const documents = createDocuments({ root: r.root, onFault: () => undefined });
    opened.push(documents);
    const tree = new WorkingTree({ root: r.root, git: new Git(r.root, { environment: () => ({ PATH: `${inside}${path.delimiter}${process.env["PATH"] ?? ""}`, HOME: r.home }) }), reader: () => documents.reader() });
    expect((await tree.read(true)).state).toEqual({ kind: "unknown", reason: "refused" });
    expect(existsSync(path.join(r.marks, "ran"))).toBe(false);
  });
});

describe.skipIf(gitProgram === undefined)("Discard Changes (FR-023)", () => {
  it("restores and deletes exactly the files it named, and leaves the index, references and every other file as they were", async () => {
    const r = repository({ files: { "a.md": "alpha\n", "b.md": "beta\n", "c.md": "gamma\n", "d.md": "delta\n", "linked/inner.md": "i\n", "ignored.log": "tracked\n" } });
    writeFileSync(path.join(r.root, ".git", "info", "exclude"), "*.tmp\n");
    r.write("a.md", "alpha changed\n");
    rmSync(path.join(r.root, "b.md"));
    r.write("new.md", "new\n");
    r.write("c.md", "gamma staged\n");
    r.git("add", "c.md");
    r.write("d.md", "delta staged\n");
    r.git("add", "d.md");
    r.write("d.md", "delta staged then changed\n");
    r.write("intended.md", "i\n");
    r.git("add", "-N", "intended.md");
    r.write("scratch.tmp", "ignored\n");
    const outside = path.join(r.marks, "outside.md");
    writeFileSync(outside, "outside\n");
    symlinkSync(outside, path.join(r.root, "link.md"));
    renameSync(path.join(r.root, "linked"), path.join(r.root, "moved"));
    symlinkSync(path.join(r.root, "moved"), path.join(r.root, "linked"));

    const tree = r.tree();
    const reading = await tree.read(true);
    const shown = listed(reading);
    expect(shown["a.md"]).toEqual(["changed", "restore"]);
    expect(shown["b.md"]).toEqual(["deleted", "restore"]);
    expect(shown["new.md"]).toEqual(["added", "delete"]);
    expect(shown["c.md"]).toEqual(["changed", { keep: "staged" }]);
    expect(shown["d.md"]).toEqual(["changed", { keep: "staged" }]);
    expect(shown["intended.md"]).toEqual(["added", { keep: "staged" }]);
    expect(shown["link.md"]).toEqual(["added", { keep: "link" }]);
    expect(shown["linked/inner.md"]?.toString()).toContain("deleted");
    expect(named(reading)).not.toContain("linked/inner.md");
    expect(await tree.difference(snapshotOf(reading), "link.md")).toEqual({ kind: "link" });

    const index = r.index();
    const metadata = r.metadata();
    const result = await tree.discard(snapshotOf(reading), named(reading));
    expect(result).toMatchObject({ outcome: "discarded", restored: 2 });
    expect(r.read("a.md")).toBe("alpha\n");
    expect(r.read("b.md")).toBe("beta\n");
    expect(existsSync(path.join(r.root, "new.md"))).toBe(false);
    expect([r.read("c.md"), r.read("d.md"), r.read("intended.md"), r.read("scratch.tmp"), readFileSync(outside, "utf8")]).toEqual(["gamma staged\n", "delta staged then changed\n", "i\n", "ignored\n", "outside\n"]);
    expect(r.index()).toBe(index);
    expect(r.metadata()).toBe(metadata);
  });

  it.each([
    ["a named file rewritten with its size and time restored", (r: Repo) => {
      const file = path.join(r.root, "a.md");
      const { atime, mtime } = statSync(file);
      writeFileSync(file, "ALPHA changed\n");
      utimesSync(file, atime, mtime);
    }],
    ["a named file removed", (r: Repo) => rmSync(path.join(r.root, "new.md"))],
    ["a named change staged", (r: Repo) => void r.git("add", "a.md")],
    ["a filter attribute and its driver added", (r: Repo) => {
      r.git("config", "filter.late.clean", "cat");
      r.write(".git/info/attributes", "a.md filter=late\n");
    }],
    ["a configured program added", (r: Repo) => void r.git("config", "hook.late.command", "true")],
  ])("refuses the whole discard, changing nothing, after %s", async (_, change) => {
    const r = repository();
    r.write("a.md", "alpha changed\n");
    r.write("new.md", "new\n");
    const tree = r.tree();
    const reading = await tree.read(true);
    change(r);
    const before = [r.read("a.md"), existsSync(path.join(r.root, "new.md"))];
    expect(await tree.discard(snapshotOf(reading), named(reading))).toEqual({ outcome: "refused", reason: "changed-since" });
    expect([r.read("a.md"), existsSync(path.join(r.root, "new.md"))]).toEqual(before);
  });

  it("refuses a list that is not exactly the reading's, and everything while a conflict is listed", async () => {
    const r = repository();
    r.write("a.md", "alpha changed\n");
    r.write("new.md", "new\n");
    const tree = r.tree();
    const reading = await tree.read(true);
    for (const paths of [["a.md"], ["a.md", "new.md", "c.md"], ["a.md", "a.md"], []]) expect(await tree.discard(snapshotOf(reading), paths), paths.join()).toEqual({ outcome: "refused", reason: "not-exact" });

    r.git("stash", "-q", "-u");
    r.git("checkout", "-q", "-b", "other");
    r.write("a.md", "theirs\n");
    r.git("commit", "-q", "-am", "theirs");
    r.git("checkout", "-q", "main");
    r.write("a.md", "ours\n");
    r.git("commit", "-q", "-am", "ours");
    expect(() => r.git("merge", "-q", "other")).toThrow();
    r.write("free.md", "free\n");
    const conflicted = await tree.read(true);
    expect(files(conflicted).find((file) => file.path === "a.md")).toMatchObject({ conflicted: true, discard: { keep: "conflicted" } });
    expect(await tree.discard(snapshotOf(conflicted), named(conflicted))).toEqual({ outcome: "refused", reason: "conflicted" });
    expect(existsSync(path.join(r.root, "free.md"))).toBe(true);
  });

  it("changes nothing in a project until a discard", async () => {
    const r = repository();
    r.write("a.md", "alpha changed\n");
    const tree = r.tree();
    const before = [r.read("a.md"), r.metadata(), r.index()];
    const reading = await tree.read(true);
    await tree.difference(snapshotOf(reading), "a.md");
    await tree.read(false);
    expect([r.read("a.md"), r.metadata(), r.index()]).toEqual(before);
  });
});
