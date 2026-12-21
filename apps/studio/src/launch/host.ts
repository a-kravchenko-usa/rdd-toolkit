import { spawn } from "node:child_process";
import { runStudio } from "../server/run.js";
import type { StudioHooks } from "../server/types.js";

// Story v2.2/005, plan PD-2 (FR-016): the headless host, both ends of it. `serve` runs the unchanged `runStudio` with no terminal and no browser; `startHost` starts it as a process of its
// own that outlives the launch. They share one line: the host says once that it is ready, or the class of why not, and nothing else. No address, credential, path or message crosses it.

export type HostReport = { readonly s: "ready" } | { readonly s: "failed"; readonly class: string; readonly pid?: number };

export interface HostHandle {
  /** What the host has said, if anything yet. */
  report(): HostReport | undefined;
  ended(): boolean;
  /** Ends the host this launch started (an orderly stop). It does nothing once the host has ended. */
  end(): void;
  /** Lets the host live on by itself. */
  release(): void;
}

export type StartHost = (node: string, entry: string, root: string, environment: NodeJS.ProcessEnv) => HostHandle;

const CLASS = /^[a-z][a-z-]{0,39}$/;

export function parseReport(line: string): HostReport | undefined {
  let value: unknown;
  try {
    value = JSON.parse(line);
  } catch {
    return undefined;
  }
  const report = value as { s?: unknown; class?: unknown; pid?: unknown } | null;
  if (report?.s === "ready") return { s: "ready" };
  if (report?.s !== "failed" || typeof report.class !== "string" || !CLASS.test(report.class)) return undefined;
  return { s: "failed", class: report.class, ...(typeof report.pid === "number" && Number.isInteger(report.pid) && report.pid > 0 ? { pid: report.pid } : {}) };
}

export const startHost: StartHost = (node, entry, root, environment) => {
  const child = spawn(node, [entry, "serve", root], { detached: true, stdio: ["ignore", "pipe", "ignore"], env: environment });
  let said: HostReport | undefined;
  let text = "";
  let ended = false;
  child.stdout?.setEncoding("utf8");
  child.stdout?.on("error", () => undefined);
  child.stdout?.on("data", (chunk: string) => {
    if (said !== undefined || text.length > 1024) return;
    text += chunk;
    const end = text.indexOf("\n");
    if (end !== -1) said = parseReport(text.slice(0, end));
  });
  child.on("error", () => {
    ended = true;
    said ??= { s: "failed", class: "not-started" };
  });
  // `close` comes after the last of its output
  child.on("close", () => {
    ended = true;
    said ??= { s: "failed", class: "ended" };
  });
  return {
    report: () => said,
    ended: () => ended,
    end() {
      if (!ended) child.kill("SIGTERM");
    },
    release() {
      child.stdout?.destroy();
      child.unref();
    },
  };
};

export interface ServePorts {
  /** Writes the one line and closes the way to the launch. */
  readonly say: (line: string) => void;
  /** Calls `listener` for each signal that asks the process to stop; returns its remover. */
  readonly signals: (listener: (name: "SIGINT" | "SIGTERM" | "SIGHUP") => void) => () => void;
  /** Ends the process at once, by the signal (a second signal). */
  readonly die: (name: "SIGINT" | "SIGTERM" | "SIGHUP") => void;
  readonly run?: typeof runStudio | undefined;
  readonly hooks?: StudioHooks | undefined;
}

/** Runs Studio for `root` until it is stopped. 0 after a requested stop, 1 otherwise, as `rdd studio` exits. */
export async function serve(root: string, ports: ServePorts): Promise<number> {
  const controller = new AbortController();
  const forced = new Set<() => void>();
  let said = false;
  const say = (report: HostReport): void => {
    if (said) return;
    said = true;
    ports.say(`${JSON.stringify(report)}\n`);
  };
  // The same as the command: the first signal stops in order, a second one ends at once
  const remove = ports.signals((name) => {
    if (!controller.signal.aborted) return controller.abort(name);
    for (const end of forced) end();
    ports.die(name);
  });
  try {
    const result = await (ports.run ?? runStudio)({
      root,
      port: undefined,
      open: false,
      signal: controller.signal,
      report: (event) => {
        if (event.kind === "ready") say({ s: "ready" });
      },
      onForcedEnding: (listener) => {
        forced.add(listener);
        return () => void forced.delete(listener);
      },
      ...(ports.hooks === undefined ? {} : { hooks: ports.hooks }),
    });
    if (result.status === "stopped") return 0;
    say({ s: "failed", class: result.status, ...(result.status === "already-running" && result.pid !== undefined ? { pid: result.pid } : {}) });
    return 1;
  } catch {
    say({ s: "failed", class: "failed" });
    return 1;
  } finally {
    remove();
  }
}
