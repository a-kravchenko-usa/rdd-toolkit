import { execFile } from "node:child_process";
import { TTY_NAME } from "../processes.js";

// Story v3.1.1/003, plan 3.1 (NFR-4): what the system says about terminals, for the display of their activity alone. This module runs `/bin/ps`
// and `/bin/stty` (literal paths, no shell, fixed arguments, a timeout and bounded output) and signals nothing. It asks for process, group and
// session numbers and states only: no name, argument, environment or file of any program.

export interface ForegroundRow {
  /** The device name without `/dev/`, as the system writes it. */
  readonly tty: string;
  readonly pid: number;
  readonly pgid: number;
  /** The process group in the foreground of the process's terminal. */
  readonly tpgid: number;
  /** Linux only: the session's leader. */
  readonly sid?: number;
  readonly stat: string;
}

export interface ForegroundPort {
  /** The processes of the given terminals; undefined when there is no answer, which is never taken as "none". */
  processes(ttys: readonly string[]): Promise<readonly ForegroundRow[] | undefined>;
  /** Whether what runs in the terminal has taken the keyboard for itself (the line editor of the system is off); undefined when there is no answer. */
  keyboardTaken(tty: string): Promise<boolean | undefined>;
}

const PS = "/bin/ps";
const STTY = "/bin/stty";

const LINE = /^\s*(\S+)\s+(\d+)\s+(\d+)\s+(-?\d+)\s+(\S+)\s*$/;
/** Linux: `tty pid pgid tpgid sid stat`. */
const LINUX_LINE = /^\s*(\S+)\s+(\d+)\s+(\d+)\s+(-?\d+)\s+(\d+)\s+(\S+)\s*$/;

/** Strict parsing of the listing's lines; undefined when any non-empty line does not match. */
export function parseForeground(stdout: string, linux: boolean): readonly ForegroundRow[] | undefined {
  const rows: ForegroundRow[] = [];
  for (const line of stdout.split("\n")) {
    if (line.trim().length === 0) continue;
    const match = (linux ? LINUX_LINE : LINE).exec(line);
    if (match === null) return undefined;
    const [, tty, pid, pgid, tpgid] = match;
    rows.push({
      tty: tty as string,
      pid: Number(pid),
      pgid: Number(pgid),
      tpgid: Number(tpgid),
      ...(linux ? { sid: Number(match[5]) } : {}),
      stat: match[linux ? 6 : 5] as string,
    });
  }
  return rows;
}

/** Reads `stty -a`: the flag `-icanon` means the keyboard is taken, `icanon` that it is not; undefined when the text says neither. */
export function parseKeyboard(stdout: string): boolean | undefined {
  const words = new Set(stdout.split(/[\s;]+/));
  return words.has("-icanon") ? true : words.has("icanon") ? false : undefined;
}

export function createSystemForeground(timeoutMs: number, maxBuffer: number, platform: NodeJS.Platform = process.platform, programs: { ps: string; stty: string } = { ps: PS, stty: STTY }): ForegroundPort {
  const linux = platform === "linux";
  const columns = linux ? "tty=,pid=,pgid=,tpgid=,sid=,stat=" : "tty=,pid=,pgid=,tpgid=,stat=";
  const run = (program: string, args: readonly string[]): Promise<{ status: number; stdout: string } | undefined> =>
    new Promise((resolve) => {
      try {
        execFile(program, [...args], { timeout: timeoutMs, maxBuffer, encoding: "utf8" }, (error, stdout) => {
          const code = error === null ? 0 : (error as { code?: unknown }).code;
          resolve(typeof code === "number" ? { status: code, stdout } : undefined);
        });
      } catch {
        resolve(undefined);
      }
    });
  return {
    async processes(ttys) {
      if (ttys.length === 0 || !ttys.every((tty) => TTY_NAME.test(tty))) return undefined;
      const result = await run(programs.ps, ["-t", ttys.join(","), "-o", columns]);
      if (result === undefined) return undefined;
      // `ps` exits 1 with no output when no process matches.
      if (result.status === 1 && result.stdout.trim().length === 0) return [];
      return result.status === 0 ? parseForeground(result.stdout, linux) : undefined;
    },
    async keyboardTaken(tty) {
      if (!TTY_NAME.test(tty)) return undefined;
      const result = await run(programs.stty, [linux ? "-F" : "-f", `/dev/${tty}`, "-a"]);
      return result?.status === 0 ? parseKeyboard(result.stdout) : undefined;
    },
  };
}
