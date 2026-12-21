import { execFile, type ChildProcess } from "node:child_process";
import { accessSync, constants, existsSync, realpathSync, statSync } from "node:fs";
import path from "node:path";
import process from "node:process";

// THE ONLY PLACE STUDIO RUNS GIT (Story v2/011, plan section 2.12, PD-16; the constitution, section 6). The user's own Git is run directly, never through a shell, with one of seven fixed
// argument vectors, and Git is kept from running any other program: the file-system monitor and the hooks folder are switched off on every run, and every configured content filter
// and configuration-defined hook is switched off by name, for Studio's runs only. The user's Git configuration is never changed. Nothing else in the product runs Git.

export const RUN_TIMEOUT_MS = 10_000;
export const RUN_OUTPUT_BYTES = 8 * 1024 * 1024;
/** More configured programs than this are not switched off one by one: the repository is refused. */
export const CONFIGURED_MAX = 64;

/** What the configuration names that would run a program while Git reads or writes a file, and whether the repository fetches what it lacks. */
export interface Configured {
  readonly filters: readonly string[];
  readonly hooks: readonly string[];
}

const CONFIGURED_NAMES = "^(filter\\.|hook\\.|extensions\\.partialclone|remote\\..*\\.promisor)";

/** The seven commands, and no other. Every path follows `--`, relative to the project, as a literal pathspec. */
export const COMMANDS = {
  repository: (): string[] => ["rev-parse", "--show-toplevel"],
  configured: (): string[] => ["config", "-z", "--name-only", "--get-regexp", CONFIGURED_NAMES],
  status: (): string[] => ["status", "--porcelain=v2", "-z", "--untracked-files=all", "--no-renames", "--ignore-submodules=all", "--", "."],
  attributes: (): string[] => ["check-attr", "-z", "--stdin", "filter"],
  difference: (file: string, against: "HEAD" | "--cached"): string[] => ["diff", "--no-color", "--no-ext-diff", "--no-textconv", "--ignore-submodules=all", against, "--", file],
  restore: (files: readonly string[]): string[] => ["restore", "--source=HEAD", "--worktree", "--", ...files],
  clean: (files: readonly string[]): string[] => ["clean", "-f", "-q", "--", ...files],
} as const;

/** The options every run carries before its command. No hook can be found beneath a path that is not a folder. */
export function globalArguments(configured: Configured = { filters: [], hooks: [] }): string[] {
  const off = (setting: string): string[] => ["-c", setting];
  return [
    "--literal-pathspecs",
    ...off("core.fsmonitor=false"),
    ...off("core.hooksPath=/dev/null"),
    ...off("core.quotepath=false"),
    ...configured.filters.flatMap((name) => [...off(`filter.${name}.clean=`), ...off(`filter.${name}.smudge=`), ...off(`filter.${name}.process=`), ...off(`filter.${name}.required=false`)]),
    ...configured.hooks.flatMap((name) => off(`hook.${name}.enabled=false`)),
  ];
}

/** The configured names of run 2's output, or `undefined` when one of them cannot be switched off exactly, or the repository fetches what it lacks. */
export function configuredOf(output: string): Configured | undefined {
  const filters = new Set<string>();
  const hooks = new Set<string>();
  for (const key of output.split("\0")) {
    if (key === "") continue;
    if (/^extensions\.partialclone$/i.test(key) || /^remote\..*\.promisor$/i.test(key)) return undefined;
    const first = key.indexOf(".");
    const last = key.lastIndexOf(".");
    const section = key.slice(0, first).toLowerCase();
    if (first === last || (section !== "filter" && section !== "hook")) continue;
    const name = key.slice(first + 1, last);
    // the `-c name=value` form cannot carry a name that holds `=` or a control character
    // eslint-disable-next-line no-control-regex
    if (/[=\u0000-\u001f\u007f]/.test(name)) return undefined;
    (section === "filter" ? filters : hooks).add(name);
  }
  return filters.size + hooks.size > CONFIGURED_MAX ? undefined : { filters: [...filters].sort(), hooks: [...hooks].sort() };
}

/** The environment of a run: Studio's own without any `GIT_*` variable, with prompting and optional locks off and fixed messages. */
export function gitEnvironment(from: NodeJS.ProcessEnv): NodeJS.ProcessEnv {
  const out: NodeJS.ProcessEnv = {};
  for (const [name, value] of Object.entries(from)) if (!name.startsWith("GIT_")) out[name] = value;
  return { ...out, GIT_TERMINAL_PROMPT: "0", GIT_OPTIONAL_LOCKS: "0", LC_ALL: "C" };
}

export type Located = { readonly ok: true; readonly program: string } | { readonly ok: false; readonly reason: "no-git" | "refused" };

/** The developer tools that the system's `git` stub needs; without them running the stub would open the system's installation dialog. */
const DEVELOPER_TOOLS = ["/Library/Developer/CommandLineTools/usr/bin/git", "/Applications/Xcode.app/Contents/Developer/usr/bin/git"];

const executable = (file: string): boolean => {
  try {
    accessSync(file, constants.X_OK);
    return statSync(file).isFile();
  } catch {
    return false;
  }
};

/** The user's `git` on the search path Studio was started with, resolved; one that lies inside the project is refused. */
export function locateGit(root: string, searchPath: string | undefined, toolsPresent: () => boolean = () => DEVELOPER_TOOLS.some((file) => existsSync(file)), platform: NodeJS.Platform = process.platform): Located {
  for (const entry of (searchPath ?? "").split(path.delimiter)) {
    const candidate = path.resolve(root, entry, "git");
    if (!executable(candidate)) continue;
    const real = realpathSync(candidate);
    const inside = (file: string): boolean => file === root || file.startsWith(`${root}${path.sep}`);
    if (inside(candidate) || inside(real)) return { ok: false, reason: "refused" };
    // macOS only: its `/usr/bin/git` is a stub that opens an installation dialog without the developer tools. On Linux it is Git itself (Story v2.2/004, FR-012).
    if (platform === "darwin" && candidate === "/usr/bin/git" && !toolsPresent()) return { ok: false, reason: "no-git" };
    return { ok: true, program: real };
  }
  return { ok: false, reason: "no-git" };
}

export type Run = { readonly ok: true; readonly code: number; readonly stdout: Buffer; readonly stderr: string } | { readonly ok: false; readonly reason: "timeout" | "failed" };

/** What the runs take from the instance; a test substitutes each. */
export interface GitHost {
  readonly environment?: () => NodeJS.ProcessEnv;
  readonly toolsPresent?: () => boolean;
  readonly timeoutMs?: number;
  readonly outputBytes?: number;
}

/** How long a Git that is asked to end is given before it is forced. */
const END_MS = 1_000;

export class Git {
  /** The runs under way, so that the instance's end can end them. */
  readonly #running = new Set<{ readonly child: ChildProcess; readonly ended: Promise<void> }>();
  #closed = false;

  constructor(
    readonly root: string,
    private readonly host: GitHost = {},
  ) {}

  locate(): Located {
    return locateGit(this.root, this.#environment()["PATH"], this.host.toolsPresent);
  }

  #environment(): NodeJS.ProcessEnv {
    return this.host.environment?.() ?? process.env;
  }

  /** One run: no shell, standard input closed after `input`, ended at the time or output limit. None starts once the runner is closed. */
  run(program: string, args: readonly string[], input?: Buffer): Promise<Run> {
    if (this.#closed) return Promise.resolve({ ok: false, reason: "failed" });
    return new Promise((resolve) => {
      let finished: () => void = () => undefined;
      const ended = new Promise<void>((done) => (finished = done));
      const child = execFile(
        program,
        [...args],
        { cwd: this.root, env: gitEnvironment(this.#environment()), timeout: this.host.timeoutMs ?? RUN_TIMEOUT_MS, maxBuffer: this.host.outputBytes ?? RUN_OUTPUT_BYTES, encoding: "buffer", shell: false, windowsHide: true },
        (error, stdout, stderr) => {
          this.#running.delete(run);
          finished();
          if (error === null) return resolve({ ok: true, code: 0, stdout, stderr: stderr.toString("utf8") });
          const failure = error as NodeJS.ErrnoException & { killed?: boolean; code?: unknown };
          if (typeof failure.code === "number") return resolve({ ok: true, code: failure.code, stdout, stderr: stderr.toString("utf8") });
          resolve({ ok: false, reason: failure.killed === true && failure.code !== "ERR_CHILD_PROCESS_STDIO_MAXBUFFER" ? "timeout" : "failed" });
        },
      );
      const run = { child, ended };
      this.#running.add(run);
      child.stdin?.on("error", () => undefined);
      child.stdin?.end(input ?? Buffer.alloc(0));
    });
  }

  /** The instance is stopping: ends every run under way and starts none afterwards. Git is asked first, so that it removes its own lock files, and forced if it does not end. */
  async close(): Promise<void> {
    this.#closed = true;
    const running = [...this.#running];
    for (const { child } of running) child.kill("SIGTERM");
    const force = setTimeout(() => {
      for (const { child } of this.#running) child.kill("SIGKILL");
    }, END_MS);
    await Promise.all(running.map((run) => run.ended));
    clearTimeout(force);
  }
}
