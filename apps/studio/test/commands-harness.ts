import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import process from "node:process";
import { agentIntegrationSources } from "@rdd-toolkit/agents";
import { initializeProject } from "@rdd-toolkit/core";
import { loadFacility } from "../src/server/terminal/facility.js";
import type { SpawnRequest } from "../src/server/terminal/pty.js";
import type { TerminalRegistry } from "../src/server/terminal/registry.js";
import type { TerminalTuning } from "../src/server/terminal/limits.js";
import type { CommandHooks } from "../src/server/commands.js";
import type { StudioHooks } from "../src/server/types.js";
import { startInstance } from "./clients.js";
import type { TestInstance } from "./clients.js";
import { installFixtureAgent } from "./fixtures/agent/install.mjs";
import { storyHub, versionHub, write } from "./records-helpers.js";
import { TerminalClient, claimed, launch } from "./terminal-client.js";
import { createHarness, waitUntil } from "./terminal-harness.js";
import type { Harness } from "./terminal-harness.js";

// Story v2/010 (NFR-6, VC-18): the shared helper of the command-dispatch tests. Every project is synthetic and temporary, the agent is the FIXTURE
// agent, and the agent search path of every instance holds directories of the test's own temporary root ONLY, so that no real agent installed on
// the machine can be found. The guard fails (never skips) when that does not hold, when a spawned program is outside the temporary root, or when
// the terminal harness's tripwire ran.

export const STORY = "knowledge/ongoing/v2/stories/003-export-reports";
export const STORIES = "knowledge/ongoing/v2/stories";
export const READY = ["Completed", "Not Started", "Not Started", "Not Started", "Not Started", "Not Started"];

export interface CommandsBench {
  readonly harness: Harness;
  /** The temporary root that everything of this bench is inside. */
  readonly work: string;
  readonly root: string;
  /** The agent search path: the fixture's `bin`. */
  readonly bin: string;
  /** A temporary directory with no agent in it. */
  readonly empty: string;
  /** The agent's user settings folder of this bench (Story v3/006). It starts with a status line of the user's, so that no agent is asked to report. */
  readonly config: string;
  /** Every program the instances' terminals spawned. */
  readonly spawned: SpawnRequest[];
  /** The argument lists the fixture agent was started with, in order. */
  agentRuns(): Array<{ arguments: string[]; cwd: string; pid: number }>;
  start(options?: StartOptions): Promise<Running>;
  assertIsolation(seam: string): void;
  dispose(): Promise<void>;
}

export interface StartOptions {
  commands?: Partial<CommandHooks>;
  tuning?: TerminalTuning;
  facility?: "platform";
  hooks?: StudioHooks;
}

export interface Running {
  readonly instance: TestInstance;
  readonly registry: TerminalRegistry;
  readonly client: TerminalClient;
  readonly capability: string;
  readonly cookie: string;
}

let requests = 0;
export const requestId = (): string => (++requests).toString(16).padStart(32, "0");

export function dispatch(command: string, target: { kind: string; path: string | null }, text: string, destination: Record<string, unknown> = { kind: "new", model: null, effort: null }): Record<string, unknown> & { request: string } {
  return { type: "dispatch", request: requestId(), agent: "claude-code", command, target, destination, text, cols: 100, rows: 30 };
}
export const planStory = (text = STORY, destination?: Record<string, unknown>): Record<string, unknown> & { request: string } =>
  dispatch("rdd-plan", { kind: "story", path: STORY }, text, destination);

/** Waits for the answer to the dispatch `request`. */
export async function answer(client: TerminalClient, request: string): Promise<Record<string, unknown>> {
  const found = (): Record<string, unknown> | undefined => client.of("dispatch-result").find((message) => message["request"] === request);
  await client.waitFor(() => found() !== undefined, `the answer to ${request}`, 20_000);
  return found() as Record<string, unknown>;
}

/** `folder` is the project folder's own name, for a test about what a path may hold (Story v3/002). */
export async function createCommandsBench(folder = "project ü"): Promise<CommandsBench> {
  const harness = await createHarness();
  const work = realpathSync(mkdtempSync(path.join(os.tmpdir(), "rdd-commands-")));
  const root = path.join(work, folder);
  const bin = path.join(work, "agent bin");
  const empty = path.join(work, "empty");
  mkdirSync(root);
  mkdirSync(empty);
  installFixtureAgent(bin);
  const config = path.join(work, "config");
  mkdirSync(config);
  writeFileSync(path.join(config, "settings.json"), '{"statusLine":{"type":"command","command":"true"}}');
  const configured = process.env["CLAUDE_CONFIG_DIR"];
  process.env["CLAUDE_CONFIG_DIR"] = config;
  const initialized = await initializeProject({ root, toolkitVersion: "0.0.0", integrationSources: agentIntegrationSources(["claude-code"]) });
  if (initialized.status !== "initialized") throw new Error(`the synthetic project was not initialized: ${initialized.status}`);
  const manifest = path.join(root, ".rdd", "manifest.json");
  const value = JSON.parse(readFileSync(manifest, "utf8")) as Record<string, unknown>;
  value["methodologyVersion"] = "2.4.0"; // the bundled methodology (the harness reads records under its contract set)
  writeFileSync(manifest, `${JSON.stringify(value, null, 2)}\n`);
  write(root, "knowledge/ongoing/v1/v1.md", versionHub("Released"));
  write(root, "knowledge/ongoing/v1/stories/001-first/001-first.md", storyHub(["Completed", "Completed", "Skipped", "Completed", "Completed", "Completed"]));
  write(root, "knowledge/ongoing/v2/v2.md", versionHub("In Development"));
  write(root, `${STORY}/003-export-reports.md`, storyHub(READY));

  const spawned: SpawnRequest[] = [];
  const instances: TestInstance[] = [];
  const clients: TerminalClient[] = [];
  const log = path.join(bin, "arguments.log");

  const assertIsolation = (seam: string): void => {
    const temporary = `${realpathSync(os.tmpdir())}${path.sep}`;
    for (const entry of seam.split(path.delimiter)) {
      if (!entry.startsWith(temporary)) throw new Error(`harness guard: the agent search path leaves the temporary root: ${entry}`);
      if (existsSync(path.join(entry, "claude")) && !entry.startsWith(work) && !entry.startsWith(temporary)) throw new Error("harness guard: an agent outside the bench is on the search path");
    }
    for (const request of spawned) {
      // A shell session is the harness's own; a program session must be inside the temporary root.
      if (request.args.length === 1 && request.args[0] === "-l") continue;
      if (!request.shell.startsWith(temporary)) throw new Error(`harness guard: a program outside the temporary root was started: ${request.shell}`);
    }
    harness.assertIsolation();
  };

  return {
    harness,
    work,
    root,
    bin,
    empty,
    config,
    spawned,
    agentRuns: () => (existsSync(log) ? readFileSync(log, "utf8").split("\n").filter(Boolean).map((line) => JSON.parse(line) as { arguments: string[]; cwd: string; pid: number }) : []),
    async start(options = {}) {
      let registry: TerminalRegistry | undefined;
      const commands: CommandHooks = { searchPath: bin, periodMs: 100, ...options.commands };
      assertIsolation(commands.searchPath as string);
      const instance = await startInstance({
        root,
        hooks: {
          ...options.hooks,
          commands,
          terminal: {
            shell: harness.shellPorts,
            control: (created) => void (registry = created),
            ...(options.tuning === undefined ? {} : { tuning: options.tuning }),
            facility: async () => {
              if (options.facility !== undefined) return { available: false, reason: options.facility };
              const facility = await loadFacility();
              if (!facility.available) throw new Error("the terminal facility is unavailable");
              return {
                available: true,
                spawn: (request) => {
                  spawned.push(request);
                  return facility.spawn(request);
                },
              };
            },
          },
        },
      });
      instances.push(instance);
      await waitUntil(() => registry !== undefined, 5_000, "the registry");
      const session = await launch(instance);
      const { client, capability } = await claimed(instance, session);
      clients.push(client);
      await client.waitFor((c) => c.of("commands").length > 0, "the commands");
      return { instance, registry: registry as unknown as TerminalRegistry, client, capability, cookie: session.cookie };
    },
    assertIsolation,
    async dispose() {
      for (const client of clients.splice(0)) client.socket.close();
      for (const instance of instances.splice(0)) await instance.stop("SIGINT");
      assertIsolation(bin);
      assertIsolation(empty);
      await harness.dispose();
      if (configured === undefined) delete process.env["CLAUDE_CONFIG_DIR"];
      else process.env["CLAUDE_CONFIG_DIR"] = configured;
      rmSync(work, { recursive: true, force: true });
    },
  };
}

/** Every regular file under `directory` with its content, to show that nothing was written into a project. */
export function snapshot(directory: string): Record<string, string> {
  const files: Record<string, string> = {};
  for (const entry of readdirSync(directory, { recursive: true, withFileTypes: true })) {
    if (entry.isFile()) files[path.relative(directory, path.join(entry.parentPath, entry.name))] = readFileSync(path.join(entry.parentPath, entry.name), "utf8");
  }
  return files;
}
