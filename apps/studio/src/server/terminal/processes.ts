import { execFile, execFileSync } from "node:child_process";

// Story v2/004, plan PD-8 (FR-016, BR-5): how the processes of a session are identified and ended. This is the ONLY Studio module that
// runs `/bin/ps` (a literal path, no shell, fixed arguments, a timeout and bounded output) and the ONLY one that signals processes.
//
// A process can have as its controlling terminal only a terminal of its own session, and a session's pseudo-terminal belongs to the
// session Studio created, so `ps -t <tty>` lists the session's processes that still have that terminal, jobs in other process
// groups included. Studio signals only what such a listing returned, immediately after listing. Listing then signalling is not
// atomic: a listed process that exits, with its identifier reused by an unrelated process inside that window, would be signalled
// wrongly. macOS hands out identifiers in increasing order and wraps at 99,999, which makes this very unlikely; it is a stated
// limit, never a claim that it cannot happen.
//
// The name of a finished terminal (`ttys012`, `pts/0`) is handed out again at once, on macOS and on Linux (probe E-8), so a listing by name
// can reach the processes of ANOTHER terminal that now has the name. A session therefore acts on a listing only while its own shell is running
// on the terminal (`session.ts`, RB-006). Linux (Story v2.2/004, FR-010, plan §3) also asks for the session number and keeps only the
// processes of the session that this terminal's shell leads (its own process number). A missing `ps` is `unknown`, never "none".

export interface ProcessEntry {
  readonly pid: number;
  readonly pgid: number;
  readonly stat: string;
}

/** `listed`: the platform's answer (possibly empty). `unknown`: the listing failed or could not be read, which is never taken as "none". */
export type Listing = { readonly kind: "listed"; readonly entries: readonly ProcessEntry[] } | { readonly kind: "unknown" };

/** The processes of a listing that are running (zombies are excepted: they are dead and wait only to be reaped). */
export function running(listing: Listing): readonly ProcessEntry[] | undefined {
  return listing.kind === "listed" ? listing.entries.filter((entry) => !entry.stat.startsWith("Z")) : undefined;
}

const LINE = /^\s*(\d+)\s+(\d+)\s+(\S+)\s*$/;
/** Linux: `pid pgid sid stat`. */
const LINUX_LINE = /^\s*(\d+)\s+(\d+)\s+(\d+)\s+(\S+)\s*$/;

/** Strict parsing of `pid pgid stat` lines; undefined when any non-empty line does not match. */
export function parseListing(stdout: string): readonly ProcessEntry[] | undefined {
  const entries: ProcessEntry[] = [];
  for (const line of stdout.split("\n")) {
    if (line.trim().length === 0) continue;
    const match = LINE.exec(line);
    if (match === null) return undefined;
    entries.push({ pid: Number(match[1]), pgid: Number(match[2]), stat: match[3] as string });
  }
  return entries;
}

/** Linux: strict parsing of `pid pgid sid stat` lines, keeping only the processes of session `leader` (the terminal's shell); undefined when any non-empty line does not match. */
export function parseLinuxListing(stdout: string, leader: number): readonly ProcessEntry[] | undefined {
  const entries: ProcessEntry[] = [];
  for (const line of stdout.split("\n")) {
    if (line.trim().length === 0) continue;
    const match = LINUX_LINE.exec(line);
    if (match === null) return undefined;
    if (Number(match[3]) === leader) entries.push({ pid: Number(match[1]), pgid: Number(match[2]), stat: match[4] as string });
  }
  return entries;
}

/** A terminal device name without `/dev/`: what a command about a terminal may be given. */
export const TTY_NAME = /^(tty[A-Za-z0-9]+|pts\/[0-9]+)$/;

/** What a session needs to find and end its processes; a test supplies its own. */
export interface ProcessesPort {
  /** `leader` is the process number of the terminal's shell, the leader of its session; Linux keeps only that session's processes, macOS ignores it. */
  list(tty: string, leader?: number): Promise<Listing>;
  listSync(tty: string, leader?: number): Listing;
  /** Sends each signal, in order, to each process group (the groups come from a listing made just before). */
  signalGroups(pgids: readonly number[], signals: readonly NodeJS.Signals[]): void;
  /** Sends each signal, in order, to each listed process (those of the shell's own process group, which a group signal would also reach the shell with). */
  signalPids(pids: readonly number[], signals: readonly NodeJS.Signals[]): void;
  /** Kills (SIGKILL) each listed process. */
  killPids(pids: readonly number[]): void;
}

/** The one program that lists processes (a literal path, no shell). A test supplies another to stand for a missing or failing one. */
const PS = "/bin/ps";

const PS_ARGUMENTS = (tty: string, linux: boolean): string[] => ["-t", tty, "-o", linux ? "pid=,pgid=,sid=,stat=" : "pid=,pgid=,stat="];

function interpret(stdout: string, status: number | string | null | undefined, linux: boolean, leader: number | undefined): Listing {
  // Linux without the terminal's session leader cannot tell this terminal's processes from those of a terminal that reused the name: unknown, whatever `ps` said.
  if (linux && leader === undefined) return { kind: "unknown" };
  // `ps` exits 1 with no output when no process matches; any other failure means unknown.
  if (status === 1 && stdout.trim().length === 0) return { kind: "listed", entries: [] };
  if (status !== 0 && status !== undefined) return { kind: "unknown" };
  const entries = linux ? parseLinuxListing(stdout, leader as number) : parseListing(stdout);
  return entries === undefined ? { kind: "unknown" } : { kind: "listed", entries };
}

export function createSystemProcesses(timeoutMs: number, syncTimeoutMs: number, maxBuffer: number, platform: NodeJS.Platform = process.platform, program: string = PS): ProcessesPort {
  const linux = platform === "linux";
  const signalOne = (target: number, signal: NodeJS.Signals): void => {
    try {
      process.kill(target, signal);
    } catch {
      // The process or group is already gone.
    }
  };
  return {
    list(tty, leader) {
      if (!TTY_NAME.test(tty)) return Promise.resolve({ kind: "unknown" });
      return new Promise((resolve) => {
        try {
          execFile(program, PS_ARGUMENTS(tty, linux), { timeout: timeoutMs, maxBuffer, encoding: "utf8" }, (error, stdout) => {
            if (error === null) resolve(interpret(stdout, 0, linux, leader));
            else {
              const code = (error as NodeJS.ErrnoException & { code?: number | string }).code;
              resolve(typeof code === "number" ? interpret(stdout, code, linux, leader) : { kind: "unknown" });
            }
          });
        } catch {
          // `ps` cannot be started at all (for example inside a sandbox that refuses setuid programs): the listing is unknown, never none.
          resolve({ kind: "unknown" });
        }
      });
    },
    listSync(tty, leader) {
      if (!TTY_NAME.test(tty)) return { kind: "unknown" };
      try {
        return interpret(execFileSync(program, PS_ARGUMENTS(tty, linux), { timeout: syncTimeoutMs, maxBuffer, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }), 0, linux, leader);
      } catch (error) {
        const status = (error as { status?: number | null }).status;
        return typeof status === "number" ? interpret(String((error as { stdout?: unknown }).stdout ?? ""), status, linux, leader) : { kind: "unknown" };
      }
    },
    signalGroups(pgids, signals) {
      for (const pgid of pgids) {
        // Never this process's own group, never a group below 2.
        if (!Number.isInteger(pgid) || pgid < 2 || pgid === process.pid) continue;
        for (const signal of signals) signalOne(-pgid, signal);
      }
    },
    signalPids(pids, signals) {
      for (const pid of pids) {
        if (!Number.isInteger(pid) || pid < 2 || pid === process.pid) continue;
        for (const signal of signals) signalOne(pid, signal);
      }
    },
    killPids(pids) {
      for (const pid of pids) {
        if (!Number.isInteger(pid) || pid < 2 || pid === process.pid) continue;
        signalOne(pid, "SIGKILL");
      }
    },
  };
}
