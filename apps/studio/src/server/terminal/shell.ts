import { accessSync, constants, statSync } from "node:fs";
import os from "node:os";

// Story v2/004, plan PD-7 (FR-002, FR-003): which shell a session runs, with what environment, and from where. This is the only
// Studio module that reads the process environment and the account database, and the only terminal module that touches the
// filesystem (`accessSync` and `statSync`, read-only). Nothing here writes, and no message carries a path.

/** What the module needs from the machine; a test supplies its own (the user database, the environment, the filesystem). */
export interface ShellPorts {
  /** The shell the operating system records for the account (the user database), if it can be read. */
  accountShell(): string | undefined;
  /** The environment of the `rdd studio` process. */
  environment(): NodeJS.ProcessEnv;
  /** Whether the path is an absolute path to an executable regular file. */
  isExecutableFile(candidate: string): boolean;
  /** The device and inode of a directory, or undefined when it is not an accessible directory. */
  directoryIdentity(directory: string): { dev: number; ino: number } | undefined;
}

export const systemShellPorts: ShellPorts = {
  accountShell() {
    try {
      const shell = os.userInfo().shell;
      return typeof shell === "string" && shell.length > 0 ? shell : undefined;
    } catch {
      return undefined;
    }
  },
  environment: () => process.env,
  isExecutableFile(candidate) {
    if (!candidate.startsWith("/")) return false;
    try {
      accessSync(candidate, constants.X_OK);
      return statSync(candidate).isFile();
    } catch {
      return false;
    }
  },
  directoryIdentity(directory) {
    try {
      const stat = statSync(directory);
      return stat.isDirectory() ? { dev: stat.dev, ino: stat.ino } : undefined;
    } catch {
      return undefined;
    }
  },
};

/** The fallbacks after the account's shell and `SHELL`, in order. */
export const FALLBACK_SHELLS = ["/bin/zsh", "/bin/bash", "/bin/sh"] as const;

/**
 * The shell to run, in order: the account's login shell, `SHELL` only as a fallback, then `/bin/zsh`, `/bin/bash`, `/bin/sh`.
 * A candidate counts when it is an absolute path to an executable regular file. Undefined when none qualifies ("no usable shell").
 */
export function resolveShell(ports: ShellPorts = systemShellPorts): string | undefined {
  const candidates = [ports.accountShell(), ports.environment()["SHELL"], ...FALLBACK_SHELLS];
  return candidates.find((candidate): candidate is string => typeof candidate === "string" && candidate.startsWith("/") && ports.isExecutableFile(candidate));
}

const UTF8 = /utf-?8/i;

/**
 * The environment of a session: the `rdd studio` process's environment unmodified, except `TERM` and `COLORTERM`, and
 * `LC_CTYPE=UTF-8` (`C.UTF-8` on Linux) when none of `LC_ALL`, `LC_CTYPE` and `LANG` is a non-empty UTF-8 value and `LC_ALL` is empty (an explicit
 * `LC_ALL` is the user's own choice and is respected). Nothing else is added and no value derives from the credential, the
 * session, the capability, the port or the instance.
 */
export function terminalEnvironment(inherited: NodeJS.ProcessEnv, platform: NodeJS.Platform = process.platform): Record<string, string> {
  const environment: Record<string, string> = {};
  for (const [name, value] of Object.entries(inherited)) if (value !== undefined) environment[name] = value;
  environment["TERM"] = "xterm-256color";
  environment["COLORTERM"] = "truecolor";
  const locale = ["LC_ALL", "LC_CTYPE", "LANG"].map((name) => environment[name] ?? "");
  const hasUtf8 = locale.some((value) => value.length > 0 && UTF8.test(value));
  const explicitAll = (environment["LC_ALL"] ?? "").length > 0;
  // macOS names the locale `UTF-8`; glibc has no such locale and would fall back to the C locale, so on Linux the one that exists everywhere is `C.UTF-8` (Story v2.2/004, FR-009).
  if (!hasUtf8 && !explicitAll) environment["LC_CTYPE"] = platform === "darwin" ? "UTF-8" : "C.UTF-8";
  return environment;
}

/** The reasons a session cannot be created, as words the page can show (FR-002): never a path, a stack or a code. */
export type CreateFailure = "no-usable-shell" | "permission-denied" | "resource-limit" | "project-unavailable" | "program-not-started";

/** The failure class of an error thrown while starting the shell. */
export function classifySpawnFailure(error: unknown): Exclude<CreateFailure, "project-unavailable" | "program-not-started"> {
  const code = (error as NodeJS.ErrnoException | undefined)?.code;
  const message = error instanceof Error ? error.message : "";
  if (code === "EMFILE" || code === "ENFILE" || code === "EAGAIN" || code === "ENOMEM" || /forkpty|openpty|EMFILE|ENFILE|EAGAIN|ENOMEM|too many open/i.test(message)) return "resource-limit";
  if (code === "EACCES" || code === "EPERM" || /posix_spawn|EACCES|EPERM|permission|not permitted/i.test(message)) return "permission-denied";
  return "no-usable-shell";
}

/** Checks that the directory is still the instance's project root (the launch directory) immediately before a shell is spawned. */
export function projectRootIsLaunchDirectory(root: string, expected: { dev: number; ino: number } | undefined, ports: ShellPorts = systemShellPorts): boolean {
  const current = ports.directoryIdentity(root);
  if (current === undefined) return false;
  return expected === undefined || (current.dev === expected.dev && current.ino === expected.ino);
}
