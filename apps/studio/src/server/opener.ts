import { spawn } from "node:child_process";
import type { ChildProcess } from "node:child_process";
import type { OpenResult, Opener } from "./types.js";

// Opening the browser (FR-013, FR-015; plan PD-4). The system's opener is asked, once, to open the launch
// address in the user's default browser. This is the only place in Studio that runs a process: one fixed
// executable, the address as the only argument, no shell, the environment unchanged, no standard stream.
// The run never waits for it, a failure is a report and never an error, and the opener process is owned:
// it is ended with the instance. The launch address is visible in the process list for as long as the
// opener runs (normally milliseconds): the residual BR-10 states, bounded by the credential's single use.

/** The macOS command that opens an address in the default browser. */
const SYSTEM_OPENER = "/usr/bin/open";
/** The Linux command (package `xdg-utils`) that opens an address in the default browser (Story v2.2/004, FR-003). */
const LINUX_OPENER = "/usr/bin/xdg-open";
const DEFAULT_TIMEOUT_MS = 10_000;

export interface SystemOpenerOptions {
  /** Another executable, so that a test can stand in for the system's opener. */
  executable?: string;
  /** How long the opener may take before it is ended and reported (10 s). */
  timeoutMs?: number;
  /** The platform; anything but macOS and Linux runs nothing. */
  platform?: NodeJS.Platform;
  /** The environment a graphical session is looked for in (Linux); the process's own by default. */
  environment?: NodeJS.ProcessEnv;
}

/** The opener, with what the instance needs to end it: gently with the instance, at once on a forced ending. */
export interface SystemOpener extends Opener {
  end(): void;
  kill(): void;
}

export function createSystemOpener(options: SystemOpenerOptions = {}): SystemOpener {
  const platform = options.platform ?? process.platform;
  const executable = options.executable ?? (platform === "linux" ? LINUX_OPENER : SYSTEM_OPENER);
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  let child: ChildProcess | undefined;

  const open = (launchAddress: string): Promise<OpenResult> => {
    if (platform !== "darwin" && platform !== "linux") return Promise.resolve({ ok: false, reason: "opening a browser is not available on this platform" });
    // Linux: without a graphical session `xdg-open` would try text browsers in the terminal; nothing is run, and the address is printed instead.
    if (platform === "linux") {
      const environment = options.environment ?? process.env;
      if ((environment["DISPLAY"] ?? "") === "" && (environment["WAYLAND_DISPLAY"] ?? "") === "") return Promise.resolve({ ok: false, reason: "there is no graphical session to open a browser in" });
    }
    return new Promise((resolve) => {
      let settled = false;
      const limit: { timer?: NodeJS.Timeout } = {};
      const settle = (result: OpenResult): void => {
        if (settled) return;
        settled = true;
        if (limit.timer !== undefined) clearTimeout(limit.timer);
        resolve(result);
      };
      let started: ChildProcess;
      try {
        started = spawn(executable, [launchAddress], { stdio: "ignore", shell: false });
      } catch (error) {
        settle({ ok: false, reason: `the opener could not be run (${(error as NodeJS.ErrnoException).code ?? "error"})` });
        return;
      }
      child = started;
      started.once("error", (error: NodeJS.ErrnoException) => settle({ ok: false, reason: error.code === "ENOENT" ? "the opener is missing" : `the opener could not be run (${error.code ?? "error"})` }));
      started.once("exit", (code, signal) => {
        if (child === started) child = undefined;
        if (signal !== null) settle({ ok: false, reason: `the opener was ended by ${signal}` });
        else if (code === 0) settle({ ok: true });
        else settle({ ok: false, reason: `the opener exited with status ${code ?? "unknown"}` });
      });
      limit.timer = setTimeout(() => {
        started.kill("SIGTERM");
        settle({ ok: false, reason: `the opener did not return within ${timeoutMs % 1000 === 0 ? `${timeoutMs / 1000} seconds` : `${timeoutMs} ms`}` });
      }, timeoutMs);
    });
  };

  return Object.assign(open, {
    end() {
      child?.kill("SIGTERM");
    },
    kill() {
      child?.kill("SIGKILL");
    },
  });
}
