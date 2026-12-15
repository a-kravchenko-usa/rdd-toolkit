import { execFile } from "node:child_process";
import path from "node:path";
import { promisify } from "node:util";
import { afterEach, describe, expect, it } from "vitest";
import { assertNoLeftovers, elapsedSeconds, leftovers, listProcesses } from "./process-leftovers.js";
import type { Listed } from "./process-leftovers.js";
import { cleanup, initializedProject, launchAddressOf, scratch, startStudio } from "./studio-helpers.js";

// Story v2/012, slice 1 (`Q-018`, VC-08): the teardown check reports what a run left running and never stops anything; `cleanup` ends the instances a test started.

const run = promisify(execFile);
const own: number[] = [];

afterEach(async () => {
  for (const pid of own.splice(0)) {
    try {
      process.kill(pid, "SIGKILL");
    } catch {
      // Already gone.
    }
  }
  await cleanup();
});

const alive = (pid: number): boolean => {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
};

const entry = (over: Partial<Listed>): Listed => ({ pid: 4242, ppid: 1, state: "S", elapsed: 5, command: "node /work/apps/cli/bin/rdd.js studio", ...over });
const options = { directory: "/work/apps/cli", ownPid: 1, runSeconds: 60 };

describe("the elapsed time of a listing", () => {
  it("reads seconds, minutes, hours and days, and nothing else", () => {
    expect(elapsedSeconds("00:07")).toBe(7);
    expect(elapsedSeconds("12:03")).toBe(723);
    expect(elapsedSeconds("01:02:03")).toBe(3723);
    expect(elapsedSeconds("2-01:02:03")).toBe(2 * 86400 + 3723);
    expect(elapsedSeconds("soon")).toBeNaN();
  });
});

describe("what counts as left behind by the run", () => {
  it("counts an orphan that started during the run and names a path of this workspace", () => {
    expect(leftovers([entry({})], options)).toHaveLength(1);
  });

  it("counts none of: a process with a living parent, an earlier run's process, a zombie, this process, another workspace's process, an unreadable age", () => {
    const listed = [
      entry({ pid: 1, ppid: 500 }),
      entry({ pid: 2, elapsed: 3600 }),
      entry({ pid: 3, state: "Z" }),
      entry({ pid: 4, command: "node /work/apps/studio/bin/rdd.js studio" }),
      entry({ pid: 5, command: "node /work/apps/cli-other/bin/x.js" }),
      entry({ pid: 6, elapsed: Number.NaN }),
    ];
    expect(leftovers(listed, { ...options, ownPid: 3 })).toEqual([]);
  });
});

describe("the check at the end of a run", () => {
  it("passes when nothing was left, and says which process was left, without stopping it, when something was", async () => {
    await assertNoLeftovers({ directory: "/work/apps/cli", startedAt: Date.now(), list: async () => [entry({ ppid: 7 })], waitMs: 50 });
    await expect(assertNoLeftovers({ directory: "/work/apps/cli", startedAt: Date.now() - 60_000, list: async () => [entry({})], waitMs: 50 })).rejects.toThrow(
      /left 1 process running \(none was stopped\):\n {2}4242 \(parent 1, running 5 s\): node \/work\/apps\/cli\/bin\/rdd\.js studio/,
    );
  });

  it("waits for a process that is still ending", async () => {
    let calls = 0;
    const list = async (): Promise<Listed[]> => (++calls < 3 ? [entry({})] : []);
    await assertNoLeftovers({ directory: "/work/apps/cli", startedAt: Date.now() - 60_000, list, waitMs: 5_000 });
    expect(calls).toBe(3);
  });

  it("finds a real orphan through the machine's own listing, fails because of it and leaves it running", async () => {
    const directory = scratch("rdd-leftover-");
    const { stdout } = await run("sh", ["-c", `'${process.execPath}' -e 'setInterval(() => {}, 1000)' '${path.join(directory, "orphan")}' >/dev/null 2>&1 & echo $!`]);
    const pid = Number(stdout.trim());
    own.push(pid);
    expect(alive(pid)).toBe(true);
    await expect(assertNoLeftovers({ directory, startedAt: Date.now() - 60_000, waitMs: 500 })).rejects.toThrow(new RegExp(`\\n {2}${pid} \\(parent 1`));
    expect(alive(pid), "the check stopped nothing").toBe(true);
    expect((await listProcesses()).some((listed) => listed.pid === pid)).toBe(true);
  });
});

describe("the helper's cleanup ends the instances a test started and left running (`Q-018`)", () => {
  it("stops a Studio instance that its test never ended", async () => {
    const root = await initializedProject();
    const instance = startStudio(root, ["--no-open"], { home: scratch("rdd-leftover-home-") });
    await launchAddressOf(instance);
    const pid = instance.child.pid ?? 0;
    expect(alive(pid)).toBe(true);
    await cleanup();
    expect(instance.child.exitCode !== null || instance.child.signalCode !== null, "the child ended").toBe(true);
    expect(alive(pid), "the process is gone").toBe(false);
  });
});
