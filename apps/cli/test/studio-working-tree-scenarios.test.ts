import { execFileSync } from "node:child_process";
import { chmodSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import process from "node:process";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PageClient } from "./document-wire.js";
import { cleanup, initializedProject, launchAddressOf, scratch, startStudio } from "./studio-helpers.js";
import { claimWire, launchWire, openWire, pageHeaders } from "./terminal-wire.js";

// Story v2/011, slice 8 (VC-19, VC-24; FR-022, FR-023, AC-021, AC-022, AC-033, AC-035, PD-14): Working Tree Review against the built `rdd studio` over the raw channel. A `git` that
// records each invocation and then runs the machine's own stands first on PATH. No browser, no real agent. Skipped, never passed, where no `git` is installed.

vi.setConfig({ testTimeout: 120_000 });
afterEach(cleanup);

const real = (process.env["PATH"] ?? "").split(path.delimiter).map((entry) => path.join(entry, "git")).find((file) => existsSync(file));
const DOC = "knowledge/ongoing/notes.md";

async function start(options: { repository?: boolean; broken?: boolean } = {}) {
  const root = await initializedProject();
  writeFileSync(path.join(root, "tracked.md"), "one\n");
  const home = scratch("rdd-tree-home-");
  const work = scratch("rdd-tree-work-");
  const log = path.join(work, "git.log");
  // `git commit` starts a detached maintenance run. It may still be working in `.git` when the folder is removed (suspected in Issue Q-049, not reproduced), so it is switched off.
  const git = (...args: string[]): void => void execFileSync(real!, ["-c", "maintenance.auto=false", "-c", "gc.auto=0", ...args], { cwd: root, env: { PATH: process.env["PATH"] ?? "", HOME: home, GIT_CONFIG_NOSYSTEM: "1", GIT_AUTHOR_NAME: "t", GIT_AUTHOR_EMAIL: "t@example.invalid", GIT_COMMITTER_NAME: "t", GIT_COMMITTER_EMAIL: "t@example.invalid" }, stdio: "ignore" });
  if (options.repository !== false) {
    git("init", "-q", "-b", "main");
    git("add", "-A");
    git("commit", "-q", "-m", "one");
  }
  writeFileSync(path.join(work, "git"), options.broken === true ? `#!/bin/sh\necho run >> '${log}'\nexit 97\n` : `#!/bin/sh\necho run >> '${log}'\nexec '${real!}' "$@"\n`);
  chmodSync(path.join(work, "git"), 0o755);
  const instance = startStudio(root, ["--no-open"], { home, command: "studio-seams", env: { PATH: `${work}${path.delimiter}${process.env["PATH"] ?? ""}` } });
  const port = await instance.port();
  const launch = await launchWire(await launchAddressOf(instance));
  const { wire } = await claimWire(port, launch);
  return {
    root,
    port,
    wire,
    cookie: launch.cookie,
    runs: (): number => (existsSync(log) ? readFileSync(log, "utf8").split("\n").filter(Boolean).length : 0),
    write: (file: string, text: string): void => writeFileSync(path.join(root, ...file.split("/")), text),
    read: (file: string): string => readFileSync(path.join(root, ...file.split("/")), "utf8"),
    async end() {
      instance.child.kill("SIGINT");
      await instance.done;
    },
  };
}

type Files = Array<{ path: string; change: string; discard: unknown }>;
const stateOf = (message: Record<string, unknown>) => message["state"] as { kind: string; snapshot: string; total: number; files: Files; reason?: string };

describe.skipIf(real === undefined)("Working Tree Review over the channel", () => {
  it("runs no Git until a page asks, then reads, shows a difference and discards exactly the named files", async () => {
    const s = await start();
    s.write("tracked.md", "one\ntwo\n");
    s.write(DOC, "# notes\n");
    const client = new PageClient(s.wire);
    await client.session(DOC);
    expect(s.runs(), "Studio's start and opening a document run no Git").toBe(0);

    s.wire.send({ type: "tree-read", seq: 1, window: true });
    const state = stateOf(await s.wire.next("tree-state", 30_000));
    expect(state.kind).toBe("changes");
    const listed = Object.fromEntries(state.files.map((file) => [file.path, file.discard]));
    expect(listed["tracked.md"]).toBe("restore");
    expect(listed[DOC]).toBe("delete");

    s.wire.send({ type: "tree-diff", seq: 2, snapshot: state.snapshot, path: "tracked.md" });
    const diff = (await s.wire.next("tree-diff-result", 30_000))["diff"] as { kind: string; lines: string[] };
    expect(diff.lines).toContain("+two");

    const paths = state.files.filter((file) => file.discard === "restore" || file.discard === "delete").map((file) => file.path);
    s.wire.send({ type: "tree-discard", snapshot: state.snapshot, paths });
    expect(await s.wire.next("tree-discard-result", 30_000)).toMatchObject({ outcome: "discarded" });
    await s.wire.until(() => s.wire.of("tree-state").length === 2, "the reading after the discard", 30_000);
    expect(s.read("tracked.md")).toBe("one\n");
    expect(existsSync(path.join(s.root, ...DOC.split("/")))).toBe(false);
    await s.end();
  });

  it("refuses the messages from a connection that has not proved the terminal capability, and runs nothing for it", async () => {
    const s = await start();
    for (const message of [{ type: "tree-read", seq: 1, window: false }, { type: "tree-discard", snapshot: "a".repeat(32), paths: [] }]) {
      const stranger = await openWire(s.port, pageHeaders(s.port, s.cookie));
      stranger.send(message);
      await stranger.closed;
      expect(stranger.of("tree-state")).toEqual([]);
    }
    expect(s.runs()).toBe(0);
    await s.end();
  });

  it.each([
    ["a project that is not a repository", { repository: false }, "not-a-repository"],
    ["a Git that fails", { broken: true }, "failed"],
  ] as const)("says the state is unknown for %s, and documents still open and save", async (_, options, reason) => {
    const s = await start(options);
    s.write(DOC, "# notes\n");
    s.wire.send({ type: "tree-read", seq: 1, window: true });
    expect(stateOf(await s.wire.next("tree-state", 30_000))).toEqual({ kind: "unknown", reason });
    const client = new PageClient(s.wire);
    const session = await client.session(DOC);
    session.edit("# notes\n\nmore\n");
    session.saveNow();
    await client.until(() => session.view().status.kind === "saved", "the save");
    expect(s.read(DOC)).toBe("# notes\n\nmore\n");
    await s.end();
  });
});
