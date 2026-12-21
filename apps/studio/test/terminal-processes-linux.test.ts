import { chmodSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createSystemProcesses, parseLinuxListing, parseListing, running } from "../src/server/terminal/processes.js";
import { createHarness, waitUntil } from "./terminal-harness.js";
import type { Harness } from "./terminal-harness.js";

// Story v2.2/004, slice 5 (plan §3 "Processes", FR-010, AC-010, E-8): on Linux the name of a finished terminal is handed out again at once, so the processes of a
// session are the processes of the SESSION its shell leads, not of whatever terminal has the name. A listing that cannot be made is never "none".

describe("the Linux listing, strictly parsed", () => {
  it("keeps only the processes of the session the terminal's shell leads, and the macOS listing is parsed as before", () => {
    const text = ["  100   100   100 Ss", "  101   101   100 S+", "  200   200   200 Ss", "  201   201   200 R+"].join("\n");
    expect(parseLinuxListing(text, 100)).toEqual([{ pid: 100, pgid: 100, stat: "Ss" }, { pid: 101, pgid: 101, stat: "S+" }]);
    expect(parseLinuxListing(text, 300)).toEqual([]);
    expect(parseListing("  100   100 Ss\n")).toEqual([{ pid: 100, pgid: 100, stat: "Ss" }]);
  });

  it("refuses a listing with a line it does not understand, and ignores blank lines", () => {
    expect(parseLinuxListing("100 100 100 Ss\nnot a line\n", 100)).toBeUndefined();
    expect(parseLinuxListing("100 100 Ss\n", 100)).toBeUndefined();
    expect(parseLinuxListing("\n \n", 100)).toEqual([]);
  });

  it("does not count a zombie as running", () => {
    expect(running({ kind: "listed", entries: [{ pid: 1, pgid: 1, stat: "Z" }, { pid: 2, pgid: 2, stat: "S" }] })).toEqual([{ pid: 2, pgid: 2, stat: "S" }]);
  });
});

describe("a listing that cannot be made is `unknown`, never none", () => {
  const stand = (body: string): string => {
    const directory = mkdtempSync(path.join(os.tmpdir(), "rdd-ps-"));
    const file = path.join(directory, "ps");
    writeFileSync(file, `#!/bin/sh\n${body}\n`);
    chmodSync(file, 0o755);
    return file;
  };

  it.each([
    ["a program that is missing", path.join(os.tmpdir(), "rdd-no-such-ps")],
    ["a program that fails", stand("exit 2")],
    ["a program that prints what it should not", stand("echo garbage")],
  ])("on Linux, for %s", async (_label, program) => {
    const processes = createSystemProcesses(2_000, 2_000, 1_000_000, "linux", program);
    expect(await processes.list("pts/1", 1234)).toEqual({ kind: "unknown" });
    expect(processes.listSync("pts/1", 1234)).toEqual({ kind: "unknown" });
  });

  it("on Linux, without the shell that leads the session, and for a name that is no terminal", async () => {
    const processes = createSystemProcesses(2_000, 2_000, 1_000_000, "linux", stand("exit 1"));
    expect(await processes.list("pts/1")).toEqual({ kind: "unknown" });
    expect(await processes.list("pts/../etc", 1)).toEqual({ kind: "unknown" });
    expect(await processes.list("pts/1; id", 1)).toEqual({ kind: "unknown" });
    expect(await processes.list("pts/1", 1)).toEqual({ kind: "listed", entries: [] });
  });

  it("asks for the session and accepts a name of the form pts/<n>", async () => {
    const file = path.join(mkdtempSync(path.join(os.tmpdir(), "rdd-ps-")), "args");
    const processes = createSystemProcesses(2_000, 2_000, 1_000_000, "linux", stand(`printf '%s\\n' "$@" > '${file}'; echo '  7  7  7 Ss'`));
    expect(await processes.list("pts/12", 7)).toEqual({ kind: "listed", entries: [{ pid: 7, pgid: 7, stat: "Ss" }] });
    const { readFileSync } = await import("node:fs");
    expect(readFileSync(file, "utf8").split("\n").filter(Boolean)).toEqual(["-t", "pts/12", "-o", "pid=,pgid=,sid=,stat="]);
    rmSync(path.dirname(file), { recursive: true, force: true });
  });
});

describe.skipIf(process.platform !== "linux")("a terminal name that was handed out again (Linux, E-8)", () => {
  let harness: Harness;
  beforeAll(async () => {
    harness = await createHarness();
  });
  afterAll(async () => {
    await harness.dispose();
  });

  it("lists nothing of another terminal's processes for the finished session, and the new session's own for itself", async () => {
    const spawn = (): ReturnType<Harness["ports"]["spawn"]> => harness.ports.spawn({ shell: "/bin/sh", args: [], cwd: harness.project, env: harness.environment, cols: 80, rows: 24 });
    const old = spawn();
    const oldExit = new Promise<void>((resolve) => old.onExit(() => resolve()));
    old.onData(() => undefined);
    old.write(Buffer.from("exit\n"));
    await oldExit;
    // The name is free now; the next terminal receives it.
    let next = spawn();
    next.onData(() => undefined);
    for (let attempt = 0; attempt < 20 && next.tty !== old.tty; attempt++) {
      next.destroy();
      next = spawn();
      next.onData(() => undefined);
    }
    try {
      expect(next.tty, "the finished terminal's name is reused at once").toBe(old.tty);
      await waitUntil(async () => {
        const mine = await harness.processes.list(next.tty, next.pid);
        return mine.kind === "listed" && mine.entries.some((entry) => entry.pid === next.pid);
      }, 5_000, "the new terminal's shell to be listed");
      // The name is the same, the session is not: nothing of the new terminal is reported for the old one.
      expect(await harness.processes.list(old.tty, old.pid)).toEqual({ kind: "listed", entries: [] });
      expect(harness.processes.listSync(old.tty, old.pid)).toEqual({ kind: "listed", entries: [] });
    } finally {
      next.destroy();
    }
  });
});
