import { spawn } from "node:child_process";
import type { ChildProcess } from "node:child_process";
import { access, open, stat } from "node:fs/promises";
import { closeSync, constants, openSync, readSync } from "node:fs";
import path from "node:path";
import process from "node:process";

/**
 * The only module in the product that executes a process and reads the filesystem on behalf of
 * an agent (FR-023). It holds exactly the operations the Toolkit may run: the version query, the agent
 * start and (Story v3/007) one bounded command of the agent's own, such as its rename. Every other module is pure.
 */

/**
 * Story v2.2/004 (FR-014, plan §4): an executable file that the system cannot run as a program (no `#!` line, wrong format, empty) is not usable and is a start failure
 * (`ENOEXEC`), on every platform. macOS refuses such a file itself. On Linux the C library's `execvp`, which Node uses, hands it to `/bin/sh` instead, so a text file with no
 * `#!` line would be RUN as a shell script: the first bytes are therefore read before each start, and only a `#!` line, or an ELF file made for this processor, is started.
 * A file that cannot be read is left to the system. Limit: formats registered with the kernel through `binfmt_misc` are not accepted.
 */
export function programRefusal(executable: string, platform: NodeJS.Platform = process.platform, arch: string = process.arch): "ENOEXEC" | undefined {
  if (platform !== "linux") return undefined;
  const machines: Readonly<Record<string, number>> = { x64: 0x3e, arm64: 0xb7 };
  let descriptor: number | undefined;
  try {
    descriptor = openSync(executable, constants.O_RDONLY | constants.O_NONBLOCK);
    const head = Buffer.alloc(20);
    const read = readSync(descriptor, head, 0, head.length, 0);
    if (read >= 2 && head[0] === 0x23 && head[1] === 0x21) return undefined;
    if (read >= 20 && head.readUInt32BE(0) === 0x7f454c46 && head[5] === 1 && head.readUInt16LE(18) === machines[arch]) return undefined;
    return "ENOEXEC";
  } catch {
    return undefined;
  } finally {
    if (descriptor !== undefined) {
      try {
        closeSync(descriptor);
      } catch {
        // A read-only descriptor: nothing to report.
      }
    }
  }
}

/** The version query reads at most this many bytes of the agent's output. */
export const VERSION_OUTPUT_LIMIT = 4096;

/**
 * FR-004: the first match, in search-path order, of `name` as a regular executable file. Only
 * absolute entries count; a symbolic link to a regular executable is a match. The path found
 * (not its real path) is what detection and start use. An unset or empty search path finds nothing.
 */
export async function findExecutable(name: string, searchPath: string | undefined): Promise<string | undefined> {
  if (searchPath === undefined || searchPath === "") return undefined;
  for (const entry of searchPath.split(path.delimiter)) {
    if (entry === "" || !path.isAbsolute(entry)) continue;
    const candidate = path.join(entry, name);
    try {
      if (!(await stat(candidate)).isFile()) continue;
      await access(candidate, constants.X_OK);
      return candidate;
    } catch {
      // Missing, a directory, a dangling link or not executable: this entry has no match.
    }
  }
  return undefined;
}

export type VersionQueryResult =
  /** The query ended by itself: `exitCode` is `null` when a signal ended it. */
  | { kind: "ended"; exitCode: number | null; signal: NodeJS.Signals | null; output: Uint8Array }
  /** It did not end within the time limit and was ended. */
  | { kind: "timeout" }
  /** The interruption signal aborted it and it was ended. */
  | { kind: "aborted" }
  /** The process could not be started. */
  | { kind: "spawn-error"; code: string };

export interface VersionQueryOptions {
  timeLimitMs: number;
  graceMs: number;
  signal?: AbortSignal;
}

/** What {@link runBounded} adds to the version query's options: where the process runs and how much of its output is kept. */
interface BoundedOptions extends VersionQueryOptions {
  cwd?: string;
  outputLimit: number;
}

/** How often a forced end is sent again while the query has not closed. */
const SWEEP_MS = 25;

/** Signals the query's process group; `false` when there was nothing to signal. */
function killGroup(pid: number, signal: NodeJS.Signals): boolean {
  try {
    process.kill(-pid, signal);
    return true;
  } catch {
    // The group is already gone.
    return false;
  }
}

/**
 * FR-005: runs `<executable> --version` and nothing else: no shell, no input, the caller's
 * environment unmodified, standard error discarded and at most {@link VERSION_OUTPUT_LIMIT}
 * bytes of standard output kept (the rest is read and discarded so the query never blocks on a
 * full pipe). The query is its own process group, so a terminal interrupt never reaches it and
 * the Toolkit ends it deterministically: a graceful request at the time limit, a forced end
 * after the grace period, and a forced end at once on an interruption or when this process exits.
 * One forced end can miss a process the query is forking at that instant, which would stay and
 * hold the output open, so it is sent again until the query has closed, and once more then.
 * It resolves only after the query has ended.
 */
export function runVersionQuery(executable: string, options: VersionQueryOptions): Promise<VersionQueryResult> {
  return runBounded(executable, ["--version"], { ...options, outputLimit: VERSION_OUTPUT_LIMIT });
}

/** Story v3/007 (FR-009): the largest part of an agent command's output that is kept. */
export const COMMAND_OUTPUT_LIMIT = 4096;

/**
 * Story v3/007 (FR-009): one command of the agent's own, run to its end and no further: `executable` with `args` (as one argument each, no shell), in `cwd`, with no standard input,
 * standard error discarded, at most {@link COMMAND_OUTPUT_LIMIT} bytes of standard output kept, and the caller's environment unmodified. It ends exactly as the version query does
 * (its own process group, a graceful end at the limit, a forced end after the grace period or on an abort), and only ever ends its own child: it never signals any other process.
 */
export function runAgentCommand(executable: string, args: readonly string[], options: VersionQueryOptions & { cwd: string }): Promise<VersionQueryResult> {
  return runBounded(executable, args, { ...options, outputLimit: COMMAND_OUTPUT_LIMIT });
}

function runBounded(executable: string, args: readonly string[], options: BoundedOptions): Promise<VersionQueryResult> {
  return new Promise((resolve) => {
    if (options.signal?.aborted === true) return resolve({ kind: "aborted" });
    const refusal = programRefusal(executable);
    if (refusal !== undefined) return resolve({ kind: "spawn-error", code: refusal });
    let child: ChildProcess;
    try {
      child = spawn(executable, [...args], { stdio: ["ignore", "pipe", "ignore"], detached: true, ...(options.cwd === undefined ? {} : { cwd: options.cwd }) });
    } catch (error) {
      // Node reports some failures (for example ENOEXEC) by throwing instead of by an error event.
      return resolve({ kind: "spawn-error", code: typeof (error as NodeJS.ErrnoException).code === "string" ? ((error as NodeJS.ErrnoException).code as string) : "UNKNOWN" });
    }
    const pid = child.pid;
    const chunks: Buffer[] = [];
    let kept = 0;
    let verdict: "timeout" | "aborted" | undefined;
    let settled = false;
    const timers: { limit?: NodeJS.Timeout; force?: NodeJS.Timeout; sweep?: NodeJS.Timeout } = {};

    const onProcessExit = (): void => {
      if (pid !== undefined) killGroup(pid, "SIGKILL");
    };
    const forceEnd = (group: number): void => {
      killGroup(group, "SIGKILL");
      timers.sweep ??= setInterval(() => {
        if (!killGroup(group, "SIGKILL")) clearInterval(timers.sweep);
      }, SWEEP_MS);
    };
    const onAbort = (): void => {
      if (settled || verdict !== undefined) return;
      verdict = "aborted";
      if (pid !== undefined) forceEnd(pid);
    };
    const finish = (result: VersionQueryResult): void => {
      if (settled) return;
      settled = true;
      clearTimeout(timers.limit);
      clearTimeout(timers.force);
      clearInterval(timers.sweep);
      // A process of an ended query that no longer holds its output is ended too
      if (verdict !== undefined && pid !== undefined) killGroup(pid, "SIGKILL");
      process.off("exit", onProcessExit);
      options.signal?.removeEventListener("abort", onAbort);
      resolve(result);
    };

    child.on("error", (error: NodeJS.ErrnoException) => finish({ kind: "spawn-error", code: typeof error.code === "string" ? error.code : "UNKNOWN" }));
    child.stdout?.on("data", (chunk: Buffer) => {
      if (kept >= options.outputLimit) return;
      const part = chunk.subarray(0, options.outputLimit - kept);
      chunks.push(part);
      kept += part.length;
    });
    child.on("close", (exitCode, signal) => {
      if (verdict === "aborted") return finish({ kind: "aborted" });
      if (verdict === "timeout") return finish({ kind: "timeout" });
      finish({ kind: "ended", exitCode, signal, output: new Uint8Array(Buffer.concat(chunks)) });
    });

    if (pid === undefined) return;
    process.on("exit", onProcessExit);
    options.signal?.addEventListener("abort", onAbort, { once: true });
    timers.limit = setTimeout(() => {
      if (settled || verdict !== undefined) return;
      verdict = "timeout";
      killGroup(pid, "SIGTERM");
      timers.force = setTimeout(() => forceEnd(pid), options.graceMs);
    }, options.timeLimitMs);
  });
}

export type AgentProcessResult =
  /** The agent ended: `exitCode` is `null` when a signal ended it. */
  | { kind: "ended"; exitCode: number | null; signal: NodeJS.Signals | null }
  /** The process could not be started. */
  | { kind: "spawn-error"; code: string };

/** A started agent: its result, and a way to send it one signal. */
export interface AgentProcess {
  /** Sends `signal` to the agent process itself (never to a group, never a forced kill by the Toolkit's own choice). */
  send(signal: NodeJS.Signals): void;
  result: Promise<AgentProcessResult>;
}

/**
 * FR-018: starts the agent, exactly one child, with the project root as its working directory
 * and the Toolkit's own standard input, output and error attached directly. There is no shell,
 * no `detached` option (the agent stays in the Toolkit's foreground process group, so the
 * terminal, job control and terminal input work as if it had been started directly) and no
 * `env` option (the caller's environment is inherited unread and unmodified). Nothing the agent
 * reads or prints passes through the Toolkit.
 */
export function startAgentProcess(executable: string, args: readonly string[], options: { cwd: string; argv0: string }): AgentProcess {
  let child: ChildProcess | undefined;
  const result = new Promise<AgentProcessResult>((resolve) => {
    const refusal = programRefusal(executable);
    if (refusal !== undefined) return resolve({ kind: "spawn-error", code: refusal });
    try {
      child = spawn(executable, [...args], { cwd: options.cwd, stdio: "inherit", argv0: options.argv0 });
    } catch (error) {
      return resolve({ kind: "spawn-error", code: typeof (error as NodeJS.ErrnoException).code === "string" ? ((error as NodeJS.ErrnoException).code as string) : "UNKNOWN" });
    }
    child.on("error", (error: NodeJS.ErrnoException) => resolve({ kind: "spawn-error", code: typeof error.code === "string" ? error.code : "UNKNOWN" }));
    child.on("close", (exitCode, signal) => resolve({ kind: "ended", exitCode, signal }));
  });
  return {
    send(signal) {
      child?.kill(signal);
    },
    result,
  };
}

/**
 * Whether this process has a controlling terminal: opening `/dev/tty` for reading succeeds
 * only then. The terminal is not made the controlling terminal of anything (`O_NOCTTY`),
 * nothing is read, and the descriptor is closed at once.
 */
export async function hasControllingTerminal(): Promise<boolean> {
  try {
    const handle = await open("/dev/tty", constants.O_RDONLY | constants.O_NOCTTY);
    await handle.close();
    return true;
  } catch {
    return false;
  }
}
