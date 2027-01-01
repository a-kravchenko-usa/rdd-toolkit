import { execFileSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { runStudio } from "@rdd-toolkit/studio";
import type { StudioEvent } from "@rdd-toolkit/studio";
import { installFixtureAgent } from "../../../apps/studio/test/fixtures/agent/install.mjs";

// Starts the real Studio, in this process, on a synthetic project of its own. Nothing of the machine's user takes part: the agent is
// Studio's fixture agent, and the shell a terminal would start is a stand-in that echoes, with its own home directory. `close` stops
// Studio through its ordinary shutdown, which ends any terminal it started, and removes everything the launcher created.

const repository = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");

/** The synthetic project's own files, beside what `rdd init` creates: one Story with one document. */
const FILES: Readonly<Record<string, string>> = {
  "knowledge/ongoing/v1/stories/001-sample-story/01-spec.md": "# Sample specification\n\nA synthetic document.\n",
};

export interface StudioUnderTest {
  /** The address that opens Studio's page with its session. */
  readonly launchAddress: string;
  /** `http://127.0.0.1:<port>`: the only origin the page may talk to. */
  readonly origin: string;
  /** How many times the fixture agent was started: each start is one line of its log, which lies outside the project. */
  agentStarts(): number;
  /** Story v3/010: the arguments of each start of the fixture agent, in order (the last is the prompt of the command). */
  agentArguments(): string[][];
  /** The synthetic project's root, for a test that changes the project's files while Studio runs. */
  readonly root: string;
  /** Story v3/007: the fixture agent's own record of the names it was asked to store (session identity to name), or nothing yet. */
  agentNames(): Readonly<Record<string, string>>;
  /** How many times the fixture agent's `/rename` ran (each is one line of its own log, outside the project). */
  agentRenames(): number;
  /** Story v2.1/011: the private temporary directory of this Studio's image attachments (the instance's own, outside the machine's), and the bytes the fixture agent has been sent since it began to capture. */
  readonly attachmentsRoot: string;
  agentInput(): Buffer;
  /** Story v3.2/002: stops Studio as `close` does and leaves the project, for another start of the same one (`root`); `close` is still due, and removes it. */
  stop(): Promise<void>;
  close(): Promise<void>;
}

/** `files` are written into the project beside the default ones, by path relative to its root (a later one replaces an earlier). */
export async function launchStudio(options: {
  readonly files?: Readonly<Record<string, string>>;
  /** Story v3/010: the integrations `rdd init` installs (default Claude Code alone). */
  readonly agents?: readonly string[];
  /** Story v3/010: called with the project's root after `rdd init` and the files, before Studio starts (for a project that records more than the bundled methodology does). */
  readonly prepare?: (root: string) => void;
  /** Story v3.1/007: the folder of the user's settings, for two Studios that share one. Left out, this Studio has its own, removed with it; the developer's is never used. */
  readonly settingsFolder?: string;
  /** Story v3.1.1/003: a real shell, by its absolute path, for a check that runs commands; left out, the stand-in that echoes. It gets the same empty home and writes no history. */
  readonly shell?: string;
  /** The name of the project's folder, for a project whose path is long (default `sample-project`). */
  readonly folder?: string;
  /** Story v3.2/002: the project of a Studio that was stopped, to start again on it as it is. */
  readonly root?: string;
} = {}): Promise<StudioUnderTest> {
  const base = realpathSync(mkdtempSync(path.join(tmpdir(), "rdd-browser-studio-")));
  const remove = (): void => rmSync(base, { recursive: true, force: true });
  const controller = new AbortController();
  try {
    const root = options.root ?? path.join(base, options.folder ?? "sample-project");
    if (options.root === undefined) {
      mkdirSync(root);
      execFileSync(process.execPath, [path.join(repository, "apps", "cli", "bin", "rdd.js"), "--cwd", root, "init", "--agent", (options.agents ?? ["claude-code"]).join(",")], { stdio: "pipe" });
      for (const [file, text] of Object.entries({ ...FILES, ...options.files })) {
        mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
        writeFileSync(path.join(root, file), text);
      }
    }
    options.prepare?.(root);
    const bin = path.join(base, "bin");
    installFixtureAgent(bin);
    const home = path.join(base, "home");
    mkdirSync(home);
    mkdirSync(path.join(base, "settings"));
    const temporary = path.join(base, "tmp");
    mkdirSync(temporary);
    const shell = path.join(bin, "stand-in-shell");
    writeFileSync(shell, "#!/bin/sh\nexec /bin/cat\n");
    chmodSync(shell, 0o755);

    let ready: (event: StudioEvent & { kind: "ready" }) => void = () => undefined;
    const serving = new Promise<StudioEvent & { kind: "ready" }>((resolve) => {
      ready = resolve;
    });
    const result = runStudio({
      root,
      port: undefined,
      open: false,
      signal: controller.signal,
      report: (event) => {
        if (event.kind === "ready") ready(event);
      },
      onForcedEnding: () => () => undefined,
      hooks: {
        settingsFolder: options.settingsFolder ?? path.join(base, "settings"),
        commands: { searchPath: bin },
        attachments: { root: temporary },
        terminal: { shell: { accountShell: () => options.shell ?? shell, environment: () => ({ PATH: "/usr/bin:/bin", HOME: home, SHELL: options.shell ?? shell, ...(options.shell === undefined ? {} : { HISTFILE: "/dev/null", BASH_SILENCE_DEPRECATION_WARNING: "1" }) }) } },
      },
    });
    const event = await Promise.race([
      serving,
      result.then((outcome) => {
        throw new Error(`Studio did not start: ${JSON.stringify(outcome)}`);
      }),
    ]);
    if (event.launchAddress === undefined) throw new Error("Studio reported no launch address");
    let closed: Promise<void> | undefined;
    const stop = async (): Promise<void> => {
      controller.abort("SIGTERM");
      await result;
    };
    return {
      launchAddress: event.launchAddress,
      origin: new URL(event.address).origin,
      root,
      agentArguments: () => {
        const log = path.join(bin, "arguments.log");
        return existsSync(log) ? readFileSync(log, "utf8").split("\n").filter((line) => line.trim() !== "").map((line) => (JSON.parse(line) as { arguments: string[] }).arguments) : [];
      },
      agentStarts: () => {
        const log = path.join(bin, "arguments.log");
        return existsSync(log) ? readFileSync(log, "utf8").split("\n").filter((line) => line.trim() !== "").length : 0;
      },
      agentNames: () => {
        const file = path.join(bin, "session-names.json");
        return existsSync(file) ? (JSON.parse(readFileSync(file, "utf8")) as Record<string, string>) : {};
      },
      attachmentsRoot: temporary,
      agentInput: () => {
        const log = path.join(bin, "input.log");
        return existsSync(log) ? Buffer.concat(readFileSync(log, "utf8").split("\n").filter(Boolean).map((line) => Buffer.from(line, "hex"))) : Buffer.alloc(0);
      },
      agentRenames: () => {
        const log = path.join(bin, "renames.log");
        return existsSync(log) ? readFileSync(log, "utf8").split("\n").filter((line) => line.trim() !== "").length : 0;
      },
      stop,
      close() {
        closed ??= (async () => {
          try {
            await stop();
          } finally {
            remove();
          }
        })();
        return closed;
      },
    };
  } catch (error) {
    controller.abort("SIGTERM");
    remove();
    throw error;
  }
}
