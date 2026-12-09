import type { IPty } from "node-pty";

// Story v2/004, plan §4.1: the ONLY Studio module that imports `node-pty` and the only one that spawns a session's process. It wraps
// the library behind a small port so that everything else is testable without it, and it loads the library lazily (the module is
// native: where it cannot be loaded, Studio still starts and says that terminals are unavailable, FR-023).

/** The pseudo-terminal of one session, as the rest of Studio sees it. */
export interface PtyHandle {
  readonly pid: number;
  /** The slave device name without `/dev/`, for example `ttys012`. */
  readonly tty: string;
  write(data: Buffer): void;
  resize(cols: number, rows: number): void;
  /** Stops reading output from the program (the kernel buffer then fills and the program waits). */
  pause(): void;
  resume(): void;
  onData(listener: (chunk: Buffer) => void): void;
  onExit(listener: (event: { exitCode: number; signal: number | undefined }) => void): void;
  /** Closes the descriptor and signals the shell with a hang-up through the library; only for a shell that has not exited. */
  destroy(): void;
}

export interface SpawnRequest {
  readonly shell: string;
  readonly args: readonly string[];
  readonly cwd: string;
  readonly env: Record<string, string>;
  readonly cols: number;
  readonly rows: number;
}

export type PtySpawn = (request: SpawnRequest) => PtyHandle;

interface NodePtyModule {
  spawn(file: string, args: string[], options: Record<string, unknown>): IPty;
}

function pick(namespace: unknown): NodePtyModule {
  const candidate = namespace as { default?: NodePtyModule } & Partial<NodePtyModule>;
  return (typeof candidate.spawn === "function" ? candidate : (candidate.default as NodePtyModule)) as NodePtyModule;
}

/** Loads node-pty (its native module included). Rejects when it cannot be loaded; `facility.ts` classifies the error. */
export async function loadPty(): Promise<PtySpawn> {
  const nodePty = pick(await import("node-pty"));
  if (typeof nodePty.spawn !== "function") throw new Error("node-pty has no spawn function");
  return (request) => {
    const terminal = nodePty.spawn(request.shell, [...request.args], { name: "xterm-256color", cols: request.cols, rows: request.rows, cwd: request.cwd, env: request.env, encoding: null });
    const slave = (terminal as IPty & { ptsName?: string }).ptsName ?? "";
    return {
      pid: terminal.pid,
      tty: slave.replace(/^\/dev\//, ""),
      write: (data) => terminal.write(data as unknown as string),
      resize: (cols, rows) => terminal.resize(cols, rows),
      pause: () => terminal.pause(),
      resume: () => terminal.resume(),
      onData: (listener) => void terminal.onData((chunk) => listener(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk as string, "utf8"))),
      onExit: (listener) => void terminal.onExit((event) => listener({ exitCode: event.exitCode, signal: event.signal })),
      destroy: () => (terminal as IPty & { destroy?: () => void }).destroy?.(),
    };
  };
}
