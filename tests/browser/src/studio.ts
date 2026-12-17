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
  close(): Promise<void>;
}

/** `files` are written into the project beside the default ones, by path relative to its root (a later one replaces an earlier). */
export async function launchStudio(options: { readonly files?: Readonly<Record<string, string>> } = {}): Promise<StudioUnderTest> {
  const base = realpathSync(mkdtempSync(path.join(tmpdir(), "rdd-browser-studio-")));
  const remove = (): void => rmSync(base, { recursive: true, force: true });
  const controller = new AbortController();
  try {
    const root = path.join(base, "sample-project");
    mkdirSync(root);
    execFileSync(process.execPath, [path.join(repository, "apps", "cli", "bin", "rdd.js"), "--cwd", root, "init", "--agent", "claude-code"], { stdio: "pipe" });
    for (const [file, text] of Object.entries({ ...FILES, ...options.files })) {
      mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
      writeFileSync(path.join(root, file), text);
    }
    const bin = path.join(base, "bin");
    installFixtureAgent(bin);
    const home = path.join(base, "home");
    mkdirSync(home);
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
        commands: { searchPath: bin },
        terminal: { shell: { accountShell: () => shell, environment: () => ({ PATH: "/usr/bin:/bin", HOME: home, SHELL: shell }) } },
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
    return {
      launchAddress: event.launchAddress,
      origin: new URL(event.address).origin,
      agentStarts: () => {
        const log = path.join(bin, "arguments.log");
        return existsSync(log) ? readFileSync(log, "utf8").split("\n").filter((line) => line.trim() !== "").length : 0;
      },
      close() {
        closed ??= (async () => {
          controller.abort("SIGTERM");
          try {
            await result;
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
