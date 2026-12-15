import { execFile } from "node:child_process";
import path from "node:path";
import { promisify } from "node:util";

// The teardown check of the suite (Story v2/012, slice 1, `Q-018`): after a run, no process that the run started is left running under this workspace.
// It only reports. It never signals, stops or kills anything: ending a process is the job of the test that started it.

const run = promisify(execFile);

export interface Listed {
  pid: number;
  ppid: number;
  state: string;
  /** Seconds since the process started (`ps` `etime`). */
  elapsed: number;
  command: string;
}

/** `[[dd-]hh:]mm:ss` as seconds; `NaN` for anything else. */
export function elapsedSeconds(text: string): number {
  const match = /^(?:(\d+)-)?(?:(\d+):)?(\d+):(\d+)$/.exec(text.trim());
  if (match === null) return Number.NaN;
  const [days, hours, minutes, seconds] = [match[1], match[2], match[3], match[4]].map((part) => (part === undefined ? 0 : Number(part)));
  return ((days ?? 0) * 24 + (hours ?? 0)) * 3600 + (minutes ?? 0) * 60 + (seconds ?? 0);
}

/** Every process of the machine, as `ps` lists it. A listing that cannot be read is an error, never an empty answer. */
export async function listProcesses(): Promise<Listed[]> {
  const { stdout } = await run("ps", ["-axww", "-o", "pid=,ppid=,stat=,etime=,command="], { maxBuffer: 64 * 1024 * 1024 });
  const listed: Listed[] = [];
  for (const line of stdout.split("\n")) {
    const match = /^\s*(\d+)\s+(\d+)\s+(\S+)\s+(\S+)\s+(.*)$/.exec(line);
    if (match === null) continue;
    listed.push({ pid: Number(match[1]), ppid: Number(match[2]), state: match[3] ?? "", elapsed: elapsedSeconds(match[4] ?? ""), command: match[5] ?? "" });
  }
  if (listed.length === 0) throw new Error("the process listing was empty");
  return listed;
}

/**
 * The processes this run left behind: orphaned (their parent is `launchd` or `init`), started since the run began (a margin of two seconds),
 * not finished (a zombie is gone), and naming a path under `directory`. Processes of earlier runs and of other workspaces are never counted.
 */
export function leftovers(listed: Listed[], options: { directory: string; ownPid: number; runSeconds: number }): Listed[] {
  const marker = `${options.directory}${path.sep}`;
  return listed.filter(
    (entry) =>
      entry.ppid === 1 && entry.pid !== options.ownPid && !entry.state.startsWith("Z") && entry.elapsed <= options.runSeconds + 2 && entry.command.includes(marker),
  );
}

/** Fails, listing each process, when the run left one behind. Waits briefly for a process that is still ending. Never stops anything. */
export async function assertNoLeftovers(options: { directory: string; startedAt: number; list?: () => Promise<Listed[]>; waitMs?: number }): Promise<void> {
  const list = options.list ?? listProcesses;
  const deadline = Date.now() + (options.waitMs ?? 3_000);
  for (;;) {
    const found = leftovers(await list(), { directory: options.directory, ownPid: process.pid, runSeconds: (Date.now() - options.startedAt) / 1000 });
    if (found.length === 0) return;
    if (Date.now() >= deadline) {
      const lines = found.map((entry) => `  ${entry.pid} (parent ${entry.ppid}, running ${entry.elapsed} s): ${entry.command}`);
      throw new Error(`the run left ${found.length} process${found.length === 1 ? "" : "es"} running (none was stopped):\n${lines.join("\n")}`);
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
}
